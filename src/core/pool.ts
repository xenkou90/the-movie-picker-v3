/** A movie in the curated pool, with just what's needed to match and pick it. */
export interface PoolMovie {
  tmdbId: number;
  imdbId: string | null;
  title: string;
  /** Only set when it differs from `title`, e.g. "Le fabuleux destin d'Amélie Poulain". */
  originalTitle: string | null;
  year: number;
}
