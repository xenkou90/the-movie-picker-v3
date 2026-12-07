import type { WatchedEntry } from "./csv/parse";
import type { PoolMovie } from "./pool";
import { normalizeTitle } from "./titles";

interface PoolIndex {
  byImdbId: Map<string, number>;
  byTitleAndYear: Map<string, Set<number>>;
  byTitle: Map<string, Set<number>>;
}

/**
 * Finds which pool movies the user has already watched and returns their
 * TMDB IDs. When an entry could mean more than one film, it is left
 * unmatched: hiding a film the user hasn't seen is worse than showing one
 * they have.
 */
export function matchWatched(
  pool: readonly PoolMovie[],
  entries: readonly WatchedEntry[],
): ReadonlySet<number> {
  const index = buildIndex(pool);
  const watched = new Set<number>();

  for (const entry of entries) {
    const tmdbId = findMatch(entry, index);
    if (tmdbId !== null) {
      watched.add(tmdbId);
    }
  }

  return watched;
}

function buildIndex(pool: readonly PoolMovie[]): PoolIndex {
  const index: PoolIndex = {
    byImdbId: new Map(),
    byTitleAndYear: new Map(),
    byTitle: new Map(),
  };

  for (const movie of pool) {
    if (movie.imdbId !== null) {
      index.byImdbId.set(movie.imdbId, movie.tmdbId);
    }
    for (const title of [movie.title, movie.originalTitle]) {
      if (title === null) {
        continue;
      }
      const key = normalizeTitle(title);
      if (key === "") {
        continue;
      }
      addTo(index.byTitle, key, movie.tmdbId);
      addTo(index.byTitleAndYear, `${key}|${movie.year}`, movie.tmdbId);
    }
  }

  return index;
}

function findMatch(entry: WatchedEntry, index: PoolIndex): number | null {
  if (entry.imdbId !== null) {
    const tmdbId = index.byImdbId.get(entry.imdbId);
    if (tmdbId !== undefined) {
      return tmdbId;
    }
  }

  const title = normalizeTitle(entry.title);
  if (title === "") {
    return null;
  }

  if (entry.year === null) {
    return onlyOne(index.byTitle.get(title));
  }

  const sameYear = index.byTitleAndYear.get(`${title}|${entry.year}`);
  if (sameYear !== undefined) {
    return onlyOne(sameYear);
  }

  const nearbyYears = new Set([
    ...(index.byTitleAndYear.get(`${title}|${entry.year - 1}`) ?? []),
    ...(index.byTitleAndYear.get(`${title}|${entry.year + 1}`) ?? []),
  ]);
  return onlyOne(nearbyYears);
}

function addTo(map: Map<string, Set<number>>, key: string, id: number): void {
  const ids = map.get(key);
  if (ids === undefined) {
    map.set(key, new Set([id]));
  } else {
    ids.add(id);
  }
}

/** The ID when the set holds exactly one, otherwise null. */
function onlyOne(ids: ReadonlySet<number> | undefined): number | null {
  if (ids === undefined || ids.size !== 1) {
    return null;
  }
  const [id] = ids;
  return id ?? null;
}
