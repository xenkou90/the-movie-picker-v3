import { describe, expect, it, vi } from "vitest";
import type { MovieDetails } from "@/core/movie";
import { pickMovie } from "./api";

const SE7EN: MovieDetails = {
  tmdbId: 807,
  imdbId: "tt0114369",
  title: "Se7en",
  originalTitle: null,
  overview: "Two homicide detectives are on a desperate hunt.",
  releaseDate: "1995-09-22",
  year: 1995,
  runtime: 127,
  genres: ["Crime"],
  rating: 8.4,
  posterPath: "/191nKfP0ehp3uIvWqgPbFmI4lv9.jpg",
  trailerKey: "vr3UZ-axauU",
};

/** A fake `fetch` that answers with `body` and `status`. */
function answer(body: unknown, status = 200) {
  return vi.fn<typeof fetch>(async () => Response.json(body, { status }));
}

describe("pickMovie", () => {
  it("returns the picked movie", async () => {
    const fetchFn = answer(SE7EN);

    await expect(pickMovie(fetchFn)).resolves.toEqual({
      ok: true,
      movie: SE7EN,
    });
    expect(fetchFn).toHaveBeenCalledWith(
      "/api/v1/pick",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it.each([
    ["pool-unavailable", 503],
    ["tmdb-unavailable", 502],
  ] as const)("passes on the API's %s error", async (error, status) => {
    await expect(pickMovie(answer({ error }, status))).resolves.toEqual({
      ok: false,
      error,
    });
  });

  it.each([
    ["an error code we don't know", answer({ error: "teapot" }, 418)],
    [
      "an error without a body",
      vi.fn<typeof fetch>(async () => new Response(null, { status: 500 })),
    ],
    [
      "an answer that isn't JSON",
      vi.fn<typeof fetch>(async () => new Response("<html>")),
    ],
    ["JSON that isn't a movie", answer({ hello: "world" })],
  ])("reports %s as unknown", async (_case, fetchFn) => {
    await expect(pickMovie(fetchFn)).resolves.toEqual({
      ok: false,
      error: "unknown",
    });
  });

  it("reports a network failure as offline", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => {
      throw new TypeError("Failed to fetch");
    });

    await expect(pickMovie(fetchFn)).resolves.toEqual({
      ok: false,
      error: "offline",
    });
  });

  it("gives up after the time limit", async () => {
    // A server that never answers: it only reacts when the request is aborted.
    const fetchFn = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(init.signal?.reason),
          );
        }),
    );

    await expect(pickMovie(fetchFn, 20)).resolves.toEqual({
      ok: false,
      error: "timeout",
    });
  });
});
