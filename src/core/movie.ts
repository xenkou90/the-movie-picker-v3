/** Everything the movie card shows about one movie. */
export interface MovieDetails {
  tmdbId: number;
  imdbId: string | null;
  title: string;
  /** Only set when it differs from `title`. */
  originalTitle: string | null;
  overview: string;
  /** "1995-12-15", or null when TMDB doesn't know it. */
  releaseDate: string | null;
  year: number | null;
  /** In minutes. */
  runtime: number | null;
  genres: string[];
  /** TMDB's average rating out of 10, rounded to one decimal. */
  rating: number | null;
  /** A TMDB image path like "/umSVjVdbVwtx5ryCA2QXL44Durm.jpg". */
  posterPath: string | null;
  /** The YouTube ID of the film's trailer, or null when TMDB has none. */
  trailerKey: string | null;
}
