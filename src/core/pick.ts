import type { PoolMovie } from "./pool";

/**
 * Picks a random movie the user hasn't watched, or returns null when there
 * is none left. `random` must return a number from 0 up to (not including) 1,
 * like `Math.random`; tests pass their own to make the result predictable.
 */
export function pickRandom(
  pool: readonly PoolMovie[],
  watched: ReadonlySet<number> = new Set(),
  random: () => number = Math.random,
): PoolMovie | null {
  const candidates = pool.filter((movie) => !watched.has(movie.tmdbId));
  const index = Math.floor(random() * candidates.length);
  return candidates[index] ?? null;
}
