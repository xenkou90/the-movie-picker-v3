const IMAGE_BASE = "https://image.tmdb.org/t/p";

/** The poster widths we use from TMDB's image servers, smallest first. */
export const POSTER_WIDTHS = [342, 500, 780] as const;

export type PosterWidth = (typeof POSTER_WIDTHS)[number];

/** A poster at one width, for example ".../w500/abc123.jpg". */
export function posterUrl(posterPath: string, width: PosterWidth): string {
  return `${IMAGE_BASE}/w${width}${posterPath}`;
}

/**
 * Every width in `srcset` form ("URL 342w, URL 500w, ..."), so the browser
 * downloads the smallest poster that is still sharp on the screen.
 */
export function posterSrcSet(posterPath: string): string {
  return POSTER_WIDTHS.map(
    (width) => `${posterUrl(posterPath, width)} ${width}w`,
  ).join(", ");
}
