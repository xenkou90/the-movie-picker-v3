import { afterEach, describe, expect, it, vi } from "vitest";
import type { PoolMovie } from "@/core/pool";
import type { LoadedPool, PoolStore } from "@/server/pool/store";
import { TmdbError, type TmdbClient } from "@/server/tmdb/client";
import type { TmdbMovieDetails } from "@/server/tmdb/schemas";
import {
  handleHealth,
  handleMovie,
  handlePick,
  handlePool,
  type ApiDependencies,
} from "./handlers";

function movie(tmdbId: number, title: string): PoolMovie {
  return { tmdbId, imdbId: null, title, originalTitle: null, year: 1995 };
}

const MOVIES = [movie(807, "Se7en"), movie(949, "Heat")];

const LOADED: LoadedPool = {
  movies: MOVIES,
  byId: new Map(MOVIES.map((m) => [m.tmdbId, m])),
  generatedAt: "2026-12-14T17:04:06.524Z",
};

function tmdbDetails(id: number): TmdbMovieDetails {
  return {
    id,
    imdb_id: null,
    title: `Movie ${id}`,
    original_title: `Movie ${id}`,
    overview: "",
    release_date: "1995-01-01",
    runtime: 100,
    genres: [],
    poster_path: null,
    vote_average: 7,
    vote_count: 100,
  };
}

function dependencies(pool: LoadedPool | null = LOADED) {
  const store: PoolStore = { get: async () => pool };
  const client = {
    discoverMovies: vi.fn<TmdbClient["discoverMovies"]>(),
    getMovieDetails: vi.fn<TmdbClient["getMovieDetails"]>(async (id) =>
      tmdbDetails(id),
    ),
  };
  const deps: ApiDependencies = {
    pool: store,
    tmdb: () => client,
    random: () => 0.9,
  };
  return { deps, client };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("handleHealth", () => {
  it("reports the pool's size and age", async () => {
    const response = await handleHealth(dependencies().deps);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "ok",
      poolSize: 2,
      poolGeneratedAt: "2026-12-14T17:04:06.524Z",
    });
  });

  it("answers 503 when there is no pool", async () => {
    const response = await handleHealth(dependencies(null).deps);
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "pool-unavailable",
    });
  });
});

describe("handlePool", () => {
  it("returns the pool with caching headers", async () => {
    const response = await handlePool(
      dependencies().deps,
      new Request("http://localhost/api/v1/pool"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("ETag")).toBe('"2026-12-14T17:04:06.524Z"');
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600");
    await expect(response.json()).resolves.toMatchObject({ movies: MOVIES });
  });

  it("answers 304 with no body when the browser already has this pool", async () => {
    const response = await handlePool(
      dependencies().deps,
      new Request("http://localhost/api/v1/pool", {
        headers: { "If-None-Match": '"2026-12-14T17:04:06.524Z"' },
      }),
    );
    expect(response.status).toBe(304);
    await expect(response.text()).resolves.toBe("");
  });
});

describe("handlePick", () => {
  it("returns the details of a random pool movie, never cached", async () => {
    const { deps, client } = dependencies();
    const response = await handlePick(deps);

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(client.getMovieDetails).toHaveBeenCalledWith(949, { videos: true });
    await expect(response.json()).resolves.toMatchObject({
      tmdbId: 949,
      title: "Movie 949",
    });
  });

  it("answers 503 when there is no pool", async () => {
    const response = await handlePick(dependencies(null).deps);
    expect(response.status).toBe(503);
  });

  it("answers 502 when TMDB fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { deps, client } = dependencies();
    client.getMovieDetails.mockRejectedValue(new TmdbError("down", 503));

    const response = await handlePick(deps);

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({
      error: "tmdb-unavailable",
    });
  });
});

describe("handleMovie", () => {
  it("returns the details of a movie in the pool, cacheable for a day", async () => {
    const response = await handleMovie(dependencies().deps, "807");
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=86400");
    await expect(response.json()).resolves.toMatchObject({ tmdbId: 807 });
  });

  it("refuses movies that aren't in the pool, without calling TMDB", async () => {
    const { deps, client } = dependencies();
    const response = await handleMovie(deps, "550");

    expect(response.status).toBe(404);
    expect(client.getMovieDetails).not.toHaveBeenCalled();
  });

  it.each(["abc", "0", "-5", "9.5", "007", " 807"])(
    "answers 400 for the ID %j",
    async (rawId) => {
      const response = await handleMovie(dependencies().deps, rawId);
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({ error: "invalid-id" });
    },
  );
});
