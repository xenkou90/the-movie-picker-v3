import type { PoolMovie } from "@/core/pool";
import { TmdbError, type TmdbClient } from "@/server/tmdb/client";

export interface BuildPoolOptions {
  client: TmdbClient;
  firstYear: number;
  lastYear: number;
  minVotes: number;
  minRuntime: number;
  /** The previous pool, so IMDb IDs don't have to be fetched again. */
  previous?: readonly PoolMovie[];
  /** Pause before each request, to stay well below TMDB's rate limit. */
  delayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  log?: (message: string) => void;
}

export interface BuildPoolResult {
  movies: PoolMovie[];
  /** Adult and softcore films that were left out. */
  excluded: number;
  /** How many films needed a details request for their IMDb ID. */
  detailsFetched: number;
}

const RETRY_DELAYS_MS = [1000, 5000, 15000];

/**
 * Builds the movie pool from TMDB: every film per year that passes the vote
 * and runtime filters, without adult or softcore films, with IMDb IDs.
 */
export async function buildPool(
  options: BuildPoolOptions,
): Promise<BuildPoolResult> {
  const {
    client,
    firstYear,
    lastYear,
    minVotes,
    minRuntime,
    previous = [],
    delayMs = 50,
    sleep = waitFor,
    log = () => {},
  } = options;

  async function request<T>(call: () => Promise<T>): Promise<T> {
    await sleep(delayMs);
    return withRetry(call, sleep);
  }

  // 1. Every qualifying film, year by year, page by page.
  const found = new Map<number, Omit<PoolMovie, "imdbId">>();
  let excluded = 0;

  for (let year = firstYear; year <= lastYear; year++) {
    let page = 1;
    let totalPages = 1;
    let yearCount = 0;
    do {
      const result = await request(() =>
        client.discoverMovies({ year, page, minVotes, minRuntime }),
      );
      totalPages = result.total_pages;
      for (const movie of result.results) {
        if (movie.adult || movie.softcore) {
          excluded++;
          continue;
        }
        found.set(movie.id, {
          tmdbId: movie.id,
          title: movie.title,
          originalTitle:
            movie.original_title === movie.title ? null : movie.original_title,
          year,
        });
        yearCount++;
      }
      page++;
    } while (page <= totalPages);
    log(`${year}: ${yearCount} films`);
  }

  // 2. IMDb IDs: reuse the previous pool's, fetch the rest.
  const knownImdbIds = new Map(
    previous.map((movie) => [movie.tmdbId, movie.imdbId]),
  );
  const movies: PoolMovie[] = [];
  let detailsFetched = 0;

  for (const film of found.values()) {
    let imdbId = knownImdbIds.get(film.tmdbId);
    if (imdbId === undefined) {
      try {
        const details = await request(() =>
          client.getMovieDetails(film.tmdbId),
        );
        // `||` on purpose: TMDB sometimes sends "" instead of null.
        imdbId = details.imdb_id || null;
      } catch (error) {
        if (error instanceof TmdbError && error.status === 404) {
          log(`Skipped ${film.title} (${film.year}): no longer on TMDB`);
          continue;
        }
        throw error;
      }
      detailsFetched++;
      if (detailsFetched % 500 === 0) {
        log(`IMDb IDs fetched: ${detailsFetched}`);
      }
    }
    movies.push({ ...film, imdbId });
  }

  return { movies, excluded, detailsFetched };
}

/** Runs `call`, retrying temporary failures after growing pauses. */
async function withRetry<T>(
  call: () => Promise<T>,
  sleep: (ms: number) => Promise<void>,
): Promise<T> {
  for (const delay of RETRY_DELAYS_MS) {
    try {
      return await call();
    } catch (error) {
      if (!isTemporary(error)) {
        throw error;
      }
      await sleep(delay);
    }
  }
  return call();
}

/** Too many requests, a TMDB server error, or a dropped connection. */
function isTemporary(error: unknown): boolean {
  if (error instanceof TmdbError) {
    return error.status === 429 || error.status >= 500;
  }
  return error instanceof TypeError;
}

function waitFor(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
