import { pickRandom } from "@/core/pick";
import type { PoolStore } from "@/server/pool/store";
import type { TmdbClient } from "@/server/tmdb/client";
import { toMovieDetails } from "@/server/tmdb/movie-details";

/** What the handlers need. The route files pass in the real ones; tests pass fakes. */
export interface ApiDependencies {
  pool: PoolStore;
  /** Afunction, so routes that don't call TMDB never need the token. */
  tmdb: () => TmdbClient;
  random?: () => number;
}

export type ApiErrorCode =
  "pool-unavailable" | "tmdb-unavailable" | "invalid-id" | "not-in-pool";

const NO_STORE = "no-store";

/** GET /api/health: is the server up, and does it have a pool? */
export async function handleHealth({
  pool,
}: ApiDependencies): Promise<Response> {
  const loaded = await pool.get();
  if (loaded === null) {
    return apiError("pool-unavailable", 503);
  }
  return Response.json(
    {
      status: "ok",
      poolSize: loaded.movies.length,
      poolGeneratedAt: loaded.generatedAt,
    },
    { headers: { "Cache-Control": NO_STORE } },
  );
}

/** GET /api/v1/pool: the whole pool, for picking on the device. */
export async function handlePool(
  { pool }: ApiDependencies,
  request: Request,
): Promise<Response> {
  const loaded = await pool.get();
  if (loaded === null) {
    return apiError("pool-unavailable", 503);
  }

  const etag = `"${loaded.generatedAt}"`;
  const headers = { "Cache-Control": "public, max-age=3600", ETag: etag };
  if (request.headers.get("If-None-Match") === etag) {
    return new Response(null, { status: 304, headers });
  }
  return Response.json(
    { generatedAt: loaded.generatedAt, movies: loaded.movies },
    { headers },
  );
}

/** GET /api/v1/pick: a random movie from the whole pool, with details. */
export async function handlePick({
  pool,
  tmdb,
  random = Math.random,
}: ApiDependencies): Promise<Response> {
  const loaded = await pool.get();
  const movie =
    loaded === null ? null : pickRandom(loaded.movies, new Set(), random);
  if (movie == null) {
    return apiError("pool-unavailable", 503);
  }
  return detailsResponse(tmdb(), movie.tmdbId, NO_STORE);
}

/** GET /api/v1/movies/:id: details for one movie in the pool. */
export async function handleMovie(
  { pool, tmdb }: ApiDependencies,
  rawId: string,
): Promise<Response> {
  if (!/^[1-9]\d*$/.test(rawId)) {
    return apiError("invalid-id", 400);
  }
  const loaded = await pool.get();
  if (loaded === null) {
    return apiError("pool-unavailable", 503);
  }
  const tmdbId = Number(rawId);
  if (!loaded.byId.has(tmdbId)) {
    return apiError("not-in-pool", 404);
  }
  return detailsResponse(tmdb(), tmdbId, "public, max-age=86400");
}

async function detailsResponse(
  client: TmdbClient,
  tmdbId: number,
  cacheControl: string,
): Promise<Response> {
  try {
    const details = await client.getMovieDetails(tmdbId, { videos: true });
    return Response.json(toMovieDetails(details), {
      headers: { "Cache-Control": cacheControl },
    });
  } catch (error) {
    console.error(`TMDB details for ${tmdbId} failed:`, error);
    return apiError("tmdb-unavailable", 502);
  }
}

function apiError(error: ApiErrorCode, status: number): Response {
  return Response.json(
    { error },
    { status, headers: { "Cache-Control": NO_STORE } },
  );
}
