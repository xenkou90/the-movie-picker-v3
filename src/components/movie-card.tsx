import { CopyTitleButton } from "@/components/copy-title-button";
import { Overview } from "@/components/overview";
import { formatReleaseDate } from "@/core/dates";
import { formatRating, formatRuntime, titleWithYear } from "@/core/format";
import {
  imdbUrl,
  letterboxdUrl,
  trailerSearchUrl,
  youtubeUrl,
} from "@/core/links";
import type { MovieDetails } from "@/core/movie";
import { posterSrcSet, posterUrl } from "@/core/poster";

/** The card's secondary buttons: outlined, so "Pick for me!" stays the main one. */
const BUTTON =
  "flex items-center justify-center rounded-xl border-2 border-accent px-4 py-2.5 text-center font-semibold text-accent hover:bg-accent hover:text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

type MovieCardProps = {
  movie: MovieDetails;
};

export function MovieCard({ movie }: MovieCardProps) {
  const releaseDate = movie.releaseDate
    ? formatReleaseDate(movie.releaseDate)
    : null;
  const runtime = formatRuntime(movie.runtime);
  const rating = formatRating(movie.rating);
  const imdb = imdbUrl(movie.imdbId);
  const trailer = youtubeUrl(movie.trailerKey);

  return (
    <article className="rounded-2xl border border-line bg-surface p-5 md:grid md:grid-cols-[18rem_1fr] md:gap-8 md:p-6">
      {movie.posterPath ? (
        // A plain <img>: TMDB's servers already provide every size we need.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={posterUrl(movie.posterPath, 342)}
          srcSet={posterSrcSet(movie.posterPath)}
          sizes="(min-width: 48rem) 18rem, 15rem"
          alt={`Poster for ${movie.title}`}
          width={500}
          height={750}
          className="mx-auto aspect-2/3 w-60 rounded-xl object-cover md:w-full"
        />
      ) : (
        <div className="mx-auto flex aspect-2/3 w-60 items-center justify-center rounded-xl border border-line bg-background p-4 text-center font-display text-lg font-bold text-muted md:w-full">
          {movie.title}
        </div>
      )}

      <div className="mt-5 md:mt-0">
        {/* tabIndex={-1}: the picker can move focus here after a new pick. */}
        <h2
          tabIndex={-1}
          className="font-display text-2xl font-bold focus:outline-none"
        >
          {movie.title}
        </h2>
        {movie.originalTitle && (
          <p className="mt-1 text-muted">{movie.originalTitle}</p>
        )}
        {movie.overview && (
          <Overview key={movie.tmdbId} text={movie.overview} />
        )}

        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
          {releaseDate && (
            <>
              <dt className="font-semibold text-accent">Release date</dt>
              <dd>{releaseDate}</dd>
            </>
          )}
          {movie.genres.length > 0 && (
            <>
              <dt className="font-semibold text-accent">Genres</dt>
              <dd>{movie.genres.join(", ")}</dd>
            </>
          )}
          {runtime && (
            <>
              <dt className="font-semibold text-accent">Runtime</dt>
              <dd>{runtime}</dd>
            </>
          )}
          {rating && (
            <>
              <dt className="font-semibold text-accent">TMDB rating</dt>
              <dd>
                <span aria-hidden="true" className="text-rating">
                  ★{" "}
                </span>
                {rating}
                <span className="sr-only"> out of 10</span>
              </dd>
            </>
          )}
        </dl>

        <div className="mt-6 grid grid-cols-2 gap-3">
          {imdb && <ExternalButton href={imdb} label="IMDb" />}
          <ExternalButton
            href={letterboxdUrl(movie.tmdbId)}
            label="Letterboxd"
          />
          {/* The real trailer when TMDB has one, otherwise a YouTube search. */}
          <ExternalButton
            href={trailer ?? trailerSearchUrl(movie.title, movie.year)}
            label="Trailer"
            hint={trailer ? undefined : "YouTube search"}
          />
          {/* Without IMDb there are 3 buttons, so the last one takes the full row. */}
          <CopyTitleButton
            text={titleWithYear(movie.title, movie.year)}
            className={imdb ? BUTTON : `${BUTTON} col-span-2`}
          />
        </div>
      </div>
    </article>
  );
}

type ExternalButtonProps = {
  href: string;
  label: string;
  /** Extra words for screen readers, before "opens in a new tab". */
  hint?: string;
};

function ExternalButton({ href, label, hint }: ExternalButtonProps) {
  return (
    <a href={href} target="_blank" rel="noopener" className={BUTTON}>
      {label}
      <span aria-hidden="true">&nbsp;↗</span>
      <span className="sr-only">
        {` (${hint ? `${hint}, ` : ""}opens in a new tab)`}
      </span>
    </a>
  );
}
