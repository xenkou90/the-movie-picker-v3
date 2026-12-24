/** "127 min", or null when the runtime is unknown. */
export function formatRuntime(minutes: number | null): string | null {
  if (minutes === null || !Number.isInteger(minutes) || minutes <= 0) {
    return null;
  }
  return `${minutes} min`;
}

/**
 * TMDB's rating with one decimal ("8.4", "7.0"), or null when there is none.
 * TMDB reports 0 for a film without votes, so 0 counts as "no rating".
 */
export function formatRating(rating: number | null): string | null {
  if (rating === null || !(rating > 0 && rating <= 10)) {
    return null;
  }
  return rating.toFixed(1);
}

/** What "Copy movie title" copies: "Se7en (1995)", or the title alone. */
export function titleWithYear(title: string, year: number | null): string {
  return year === null ? title : `${title} (${year})`;
}
