/** The film's page on IMDb, or null when there's no valid IMDb title ID. */
export function imdbUrl(imdbId: string | null): string | null {
  if (imdbId === null || !/^tt\d+$/.test(imdbId)) {
    return null;
  }
  return `https://www.imdb.com/title/${imdbId}/`;
}

/** Letterboxd looks the film up by its TMDB ID and redirects to its page. */
export function letterboxdUrl(tmdbId: number): string {
  return `https://letterboxd.com/tmdb/${tmdbId}`;
}
