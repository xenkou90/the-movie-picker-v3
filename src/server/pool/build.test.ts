import { describe, expect, it, vi } from "vitest";
import type { PoolMovie } from "@/core/pool";
import { TmdbError, type TmdbClient } from "@/server/tmdb/client";
import type {
  TmdbDiscoverMovie,
  TmdbMovieDetails,
} from "@/server/tmdb/schemas";
import { buildPool } from "./build";

function discovered(
  id: number,
  title: string,
  extra: Partial<TmdbDiscoverMovie> = {},
): TmdbDiscoverMovie {
  return {
    id,
    title,
    original_title: title,
    release_date: "",
    vote_count: 500,
    adult: false,
    softcore: false,
    ...extra,
  };
}

function details(id: number, imdbId: string | null): TmdbMovieDetails {
  return {
    id,
    imdb_id: imdbId,
    title: "",
    original_title: "",
    overview: "",
    release_date: "",
    runtime: 100,
    genres: [],
    poster_path: null,
    vote_average: 7,
    vote_count: 500,
  };
}

/**
 * A fake TMDB client. `pagesByYear` holds each year's discover pages;
 * `imdbIds` holds what the details call returns for each film.
 */
function fakeClient(
  pagesByYear: Record<number, TmdbDiscoverMovie[][]>,
  imdbIds: Record<number, string | null> = {},
) {
  return {
    discoverMovies: vi.fn<TmdbClient["discoverMovies"]>(
      async ({ year, page }) => {
        const pages = pagesByYear[year] ?? [];
        return {
          page,
          total_pages: pages.length,
          total_results: pages.flat().length,
          results: pages[page - 1] ?? [],
        };
      },
    ),
    getMovieDetails: vi.fn<TmdbClient["getMovieDetails"]>(async (id) =>
      details(id, imdbIds[id] ?? null),
    ),
  };
}

const noWait = async () => {};

const BASE = {
  firstYear: 1995,
  lastYear: 1996,
  minVotes: 200,
  minRuntime: 40,
  delayMs: 0,
  sleep: noWait,
};

describe("buildPool", () => {
  it("collects every page of every year and turns the films into pool movies", async () => {
    const client = fakeClient(
      {
        1995: [[discovered(807, "Se7en")], [discovered(949, "Heat")]],
        1996: [
          [
            discovered(1, "Ponette"),
            discovered(2, "Breaking the Waves", {
              original_title: "Breaking the Waves",
            }),
            discovered(3, "The Eel", { original_title: "Unagi" }),
          ],
        ],
      },
      { 807: "tt0114369", 949: "tt0113277" },
    );

    const { movies } = await buildPool({ ...BASE, client });

    expect(movies).toEqual<PoolMovie[]>([
      {
        tmdbId: 807,
        imdbId: "tt0114369",
        title: "Se7en",
        originalTitle: null,
        year: 1995,
      },
      {
        tmdbId: 949,
        imdbId: "tt0113277",
        title: "Heat",
        originalTitle: null,
        year: 1995,
      },
      {
        tmdbId: 1,
        imdbId: null,
        title: "Ponette",
        originalTitle: null,
        year: 1996,
      },
      {
        tmdbId: 2,
        imdbId: null,
        title: "Breaking the Waves",
        originalTitle: null,
        year: 1996,
      },
      {
        tmdbId: 3,
        imdbId: null,
        title: "The Eel",
        originalTitle: "Unagi",
        year: 1996,
      },
    ]);
    expect(client.discoverMovies).toHaveBeenCalledTimes(3);
  });

  it("leaves out adult and softcore films and counts them", async () => {
    const client = fakeClient({
      1995: [
        [
          discovered(1, "Kept"),
          discovered(2, "Adult", { adult: true }),
          discovered(3, "Softcore", { softcore: true }),
        ],
      ],
    });

    const result = await buildPool({ ...BASE, client });

    expect(result.movies.map((movie) => movie.tmdbId)).toEqual([1]);
    expect(result.excluded).toBe(2);
  });

  it("fetches IMDb IDs only for films that aren't in the previous pool", async () => {
    const client = fakeClient(
      { 1995: [[discovered(807, "Se7en"), discovered(949, "Heat")]] },
      { 949: "tt0113277" },
    );
    const previous: PoolMovie[] = [
      {
        tmdbId: 807,
        imdbId: "tt0114369",
        title: "Seven",
        originalTitle: null,
        year: 1995,
      },
    ];

    const result = await buildPool({ ...BASE, client, previous });

    expect(client.getMovieDetails).toHaveBeenCalledTimes(1);
    expect(client.getMovieDetails).toHaveBeenCalledWith(949);
    expect(result.detailsFetched).toBe(1);
    expect(result.movies[0]).toMatchObject({
      imdbId: "tt0114369",
      title: "Se7en",
    });
  });

  it("stores an empty IMDb ID as null", async () => {
    const client = fakeClient({ 1995: [[discovered(1, "Ponette")]] }, {});
    client.getMovieDetails.mockResolvedValueOnce({
      ...details(1, null),
      imdb_id: "",
    });

    const { movies } = await buildPool({ ...BASE, client });

    expect(movies[0]?.imdbId).toBeNull();
  });

  it("skips a film whose details no longer exist", async () => {
    const client = fakeClient({
      1995: [[discovered(1, "Gone"), discovered(2, "Still here")]],
    });
    client.getMovieDetails.mockRejectedValueOnce(
      new TmdbError("not found", 404),
    );

    const { movies } = await buildPool({ ...BASE, client });

    expect(movies.map((movie) => movie.tmdbId)).toEqual([2]);
  });

  it("waits and retries when TMDB says there are too many requests", async () => {
    const client = fakeClient({ 1995: [[discovered(1, "Ponette")]] });
    client.discoverMovies.mockRejectedValueOnce(
      new TmdbError("too many requests", 429),
    );
    const sleep = vi.fn(noWait);

    const { movies } = await buildPool({ ...BASE, client, sleep });

    expect(movies).toHaveLength(1);
    expect(sleep).toHaveBeenCalledWith(1000);
  });

  it("stops straight away when the token is wrong", async () => {
    const client = fakeClient({ 1995: [[discovered(1, "Ponette")]] });
    client.discoverMovies.mockRejectedValue(new TmdbError("bad token", 401));

    await expect(buildPool({ ...BASE, client })).rejects.toMatchObject({
      status: 401,
    });
    expect(client.discoverMovies).toHaveBeenCalledTimes(1);
  });

  it("gives up after repeated temporary failures", async () => {
    const client = fakeClient({ 1995: [[discovered(1, "Ponette")]] });
    client.discoverMovies.mockRejectedValue(new TmdbError("server error", 503));

    await expect(buildPool({ ...BASE, client })).rejects.toMatchObject({
      status: 503,
    });
    expect(client.discoverMovies).toHaveBeenCalledTimes(4);
  });
});
