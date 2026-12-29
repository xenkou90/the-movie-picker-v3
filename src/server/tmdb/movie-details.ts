import type { MovieDetails } from "@/core/movie";
import type { TmdbMovieDetails, TmdbVideo } from "./schemas";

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
    trailerKey: pickTrailerKey(tmdb.videos?.results ?? []),
  };
}

/** What counts as "the trailer", best first. */
const TRAILER_PREFERENCES = [
  { type: "Trailer", officialOnly: true },
  { type: "Trailer", officialOnly: false },
  { type: "Teaser", officialOnly: true },
  { type: "Teaser", officialOnly: false },
] as const;

/**
 * The YouTube key of the film's trailer: English, on YouTube, following
 * TRAILER_PREFERENCES, and the oldest (the original trailer) when several
 * match. Null when nothing matches, so the card falls back to a search.
 */
export function pickTrailerKey(videos: readonly TmdbVideo[]): string | null {
  const candidates = videos.filter(
    (video) => video.site === "YouTube" && video.iso_639_1 === "en",
  );

  for (const { type, officialOnly } of TRAILER_PREFERENCES) {
    const matches = candidates.filter(
      (video) => video.type === type && (video.official || !officialOnly),
    );
    // ISO dates ("2014-02-28T19:27:44.000Z") sort in time order as text.
    const oldest = matches.toSorted((a, b) =>
      a.published_at.localeCompare(b.published_at),
    )[0];
    if (oldest) {
      return oldest.key;
    }
  }
  return null;
}
