import { describe, expect, it, vi } from "vitest";
import { createTmdbClient, TmdbError } from "./client";

// Trimmed from real TMDB responses for Heat and Se7en, plus fields we ignore.
const HEAT_DETAILS = {
  adult: false,
  budget: 60000000,
  genres: [
    { id: 80, name: "Crime" },
    { id: 18, name: "Drama" },
  ],
  id: 949,
  imdb_id: "tt0113277",
  original_title: "Heat",
  overview: "Obsessive master thief Neil McCauley leads a top-notch crew.",
  poster_path: "/umSVjVdbVwtx5ryCA2QXL44Durm.jpg",
  release_date: "1995-12-15",
  runtime: 170,
  title: "Heat",
  vote_average: 8.0,
  vote_count: 8993,
};

const SE7EN = {
  adult: false,
  genre_ids: [80, 9648, 53],
  id: 807,
  title: "Se7en",
  original_title: "Se7en",
  release_date: "1995-09-22",
  vote_count: 24385,
};

const DISCOVER_PAGE = {
  page: 1,
  total_pages: 9,
  total_results: 176,
  results: [{ ...SE7EN, softcore: false }],
};

/** A fake `fetch` that always answers with `body` and records its calls. */
function fakeFetch(body: unknown, status = 200) {
  return vi.fn<typeof fetch>(async () => Response.json(body, { status }));
}

describe("createTmdbClient", () => {
  it("asks for the videos only when asked", async () => {
    const fetchFn = fakeFetch(HEAT_DETAILS);
    const client = createTmdbClient("test-token", fetchFn);

    await client.getMovieDetails(949, { videos: true });
    await client.getMovieDetails(949);

    expect(fetchFn.mock.calls.map(([url]) => url)).toEqual([
      "https://api.themoviedb.org/3/movie/949?language=en-US&append_to_response=videos",
      "https://api.themoviedb.org/3/movie/949?language=en-US",
    ]);
  });

  it("keeps the videos TMDB sends", async () => {
    const video = {
      iso_639_1: "en",
      key: "znmZoVkCjpI",
      site: "YouTube",
      type: "Trailer",
      official: true,
      published_at: "2014-02-28T19:27:44.000Z",
      size: 1080,
    };
    const client = createTmdbClient(
      "test-token",
      fakeFetch({ ...HEAT_DETAILS, videos: { results: [video] } }),
    );

    const details = await client.getMovieDetails(949, { videos: true });

    expect(details.videos?.results).toEqual([
      {
        iso_639_1: "en",
        key: "znmZoVkCjpI",
        site: "YouTube",
        type: "Trailer",
        official: true,
        published_at: "2014-02-28T19:27:44.000Z",
      },
    ]);
  });

  it("ignores a broken video list instead of failing the details", async () => {
    const client = createTmdbClient(
      "test-token",
      fakeFetch({ ...HEAT_DETAILS, videos: { results: [{ key: 42 }] } }),
    );

    const details = await client.getMovieDetails(949, { videos: true });

    expect(details.title).toBe("Heat");
    expect(details.videos).toBeUndefined();
  });

  it("gets movie details and keeps only the fields we use", async () => {
    const client = createTmdbClient("test-token", fakeFetch(HEAT_DETAILS));
    const details = await client.getMovieDetails(949);

    expect(details).toMatchObject({
      id: 949,
      imdb_id: "tt0113277",
      runtime: 170,
    });
    expect(details).not.toHaveProperty("budget");
  });

  it("sends the token as a Bearer header and asks for English", async () => {
    const fetchFn = fakeFetch(HEAT_DETAILS);
    await createTmdbClient("test-token", fetchFn).getMovieDetails(949);

    expect(fetchFn).toHaveBeenCalledWith(
      "https://api.themoviedb.org/3/movie/949?language=en-US",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
      }),
    );
  });

  it("asks discover for one year, most-voted first, with our filters", async () => {
    const fetchFn = fakeFetch(DISCOVER_PAGE);
    const page = await createTmdbClient("test-token", fetchFn).discoverMovies({
      year: 1995,
      page: 2,
      minVotes: 200,
      minRuntime: 40,
    });

    const url = new URL(String(fetchFn.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/3/discover/movie");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      language: "en-US",
      primary_release_year: "1995",
      sort_by: "vote_count.desc",
      "vote_count.gte": "200",
      "with_runtime.gte": "40",
      include_adult: "false",
      include_video: "false",
      page: "2",
    });
    expect(page.results[0]).toMatchObject({ id: 807, title: "Se7en" });
  });

  it("accepts a movie without a poster or an IMDb ID", async () => {
    const client = createTmdbClient(
      "test-token",
      fakeFetch({ ...HEAT_DETAILS, poster_path: null, imdb_id: null }),
    );
    await expect(client.getMovieDetails(949)).resolves.toMatchObject({
      poster_path: null,
      imdb_id: null,
    });
  });

  it("treats a missing softcore flag as false", async () => {
    const client = createTmdbClient(
      "test-token",
      fakeFetch({ ...DISCOVER_PAGE, results: [SE7EN] }),
    );
    const page = await client.discoverMovies({
      year: 1995,
      page: 1,
      minVotes: 200,
      minRuntime: 40,
    });
    expect(page.results[0]?.softcore).toBe(false);
  });

  it("throws a TmdbError with the status when TMDB answers with an error", async () => {
    const client = createTmdbClient(
      "wrong-token",
      fakeFetch({ status_message: "Invalid API key" }, 401),
    );
    await expect(client.getMovieDetails(949)).rejects.toMatchObject({
      name: "TmdbError",
      status: 401,
    });
  });

  it("throws a TmdbError when the data has an unexpected shape", async () => {
    const client = createTmdbClient(
      "test-token",
      fakeFetch({ ...HEAT_DETAILS, id: "949" }),
    );
    await expect(client.getMovieDetails(949)).rejects.toThrow(TmdbError);
  });
});
