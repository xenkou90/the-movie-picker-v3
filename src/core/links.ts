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

/** A YouTube search for the film's trailer: "Se7en 1995 trailer". */
export function trailerSearchUrl(title: string, year: number | null): string {
  const query = year === null ? `${title} trailer` : `${title} ${year} trailer`;
  return `https://www.youtube.com/results?${new URLSearchParams({ search_query: query })}`;
}

/** The YouTube video, or null when the key isn't a valid YouTube video ID. */
export function youtubeUrl(key: string | null): string | null {
  if (key === null || !/^[A-Za-z0-9_-]{11}$/.test(key)) {
    return null;
  }
  return `https://www.youtube.com/watch?v=${key}`;
}
