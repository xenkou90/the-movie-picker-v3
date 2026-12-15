import type { MovieDetails } from "@/core/movie";
import type { TmdbMovieDetails } from "./schemas";

/** Converts TMDB's movie details into the shape our API returns. */
export function toMovieDetails(tmdb: TmdbMovieDetails): MovieDetails {
  const releaseDate = /^\d{4}-\d{2}-\d{2}$/.test(tmdb.release_date)
    ? tmdb.release_date
    : null;

  return {
    tmdbId: tmdb.id,
    // `||` on purpose: TMDB sometimes sends "" instead of null.
    imdbId: tmdb.imdb_id || null,
    title: tmdb.title,
    originalTitle:
      tmdb.original_title === tmdb.title ? null : tmdb.original_title,
    overview: tmdb.overview,
    releaseDate,
    year: releaseDate === null ? null : Number(releaseDate.slice(0, 4)),
    runtime: tmdb.runtime || null,
    genres: tmdb.genres.map((genre) => genre.name),
    rating:
      tmdb.vote_count === 0 ? null : Math.round(tmdb.vote_average * 10) / 10,
    posterPath: tmdb.poster_path,
  };
}
