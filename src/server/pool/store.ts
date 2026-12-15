import "server-only";
import { stat } from "node:fs/promises";
import type { PoolMovie } from "@/core/pool";
import { POOL_PATH, readPoolFile } from "./file";
import type { PoolFile } from "./schema";

/** The pool as the server uses it: the list, plus a lookup by TMDB ID. */
export interface LoadedPool {
  movies: readonly PoolMovie[];
  byId: ReadonlyMap<number, PoolMovie>;
  generatedAt: string;
}

export interface PoolStore {
  /** The current pool, or null when there is none to serve. */
  get(): Promise<LoadedPool | null>;
}

/**
 * Keeps the pool file in memory and reloads it when the file changes, so the
 * weekly sync takes effect without restarting the server. When a new file is
 * broken, the previous pool keeps being served.
 */
export function createPoolStore(path: string): PoolStore {
  let current: { fileKey: string; pool: LoadedPool | null } | null = null;
  let checking: Promise<LoadedPool | null> | null = null;

  async function refresh(): Promise<LoadedPool | null> {
    const fileKey = await describeFile(path);
    if (fileKey === null || fileKey === current?.fileKey) {
      return current?.pool ?? null;
    }

    const previous = current?.pool ?? null;
    try {
      const file = await readPoolFile(path);
      current = {
        fileKey,
        pool: file === null ? previous : toLoadedPool(file),
      };
    } catch (error) {
      console.error(`Couldn't load ${path}; keeping the previous pool.`, error);
      current = { fileKey, pool: previous };
    }
    return current.pool;
  }

  return {
    get() {
      // Requests that arrive together share one check instead of each
      // reading the file.
      checking ??= refresh().finally(() => {
        checking = null;
      });
      return checking;
    },
  };
}

function toLoadedPool(file: PoolFile): LoadedPool {
  return {
    movies: file.movies,
    byId: new Map(file.movies.map((movie) => [movie.tmdbId, movie])),
    generatedAt: file.generatedAt,
  };
}

/** Changes whenever the file is replaced; null when there is no file. */
async function describeFile(path: string): Promise<string | null> {
  try {
    const info = await stat(path);
    return `${info.mtimeMs}:${info.size}`;
  } catch {
    return null;
  }
}

/** The app's pool store, reading the file the sync script writes. */
export const poolStore = createPoolStore(POOL_PATH);
