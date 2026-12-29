import { MovieCard } from "@/components/movie-card";
import type { MovieDetails } from "@/core/movie";

// A fixed example film, to design the card. Replaced by real picks next.
const EXAMPLE_MOVIE: MovieDetails = {
  tmdbId: 807,
  imdbId: "tt0114369",
  title: "Se7en",
  originalTitle: null,
  overview:
    'Two homicide detectives are on a desperate hunt for a serial killer whose crimes are based on the "seven deadly sins" in this dark and haunting film that takes viewers from the tortured remains of one victim to the next. The seasoned Det. Somerset researches each sin in an effort to get inside the killer\'s mind, while his novice partner, Mills, scoffs at his efforts to unravel the case.',
  releaseDate: "1995-09-22",
  year: 1995,
  runtime: 127,
  genres: ["Crime", "Mystery", "Thriller"],
  rating: 8.4,
  posterPath: "/191nKfP0ehp3uIvWqgPbFmI4lv9.jpg",
  trailerKey: "vr3UZ-axauU",
};

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 md:flex md:flex-1 md:flex-col md:justify-center">
      <div className="flex flex-col items-center gap-3 text-center md:flex-row md:justify-center md:gap-6">
        <h1 className="text-muted md:text-lg">
          Can&apos;t decide? Let us pick.
        </h1>
        <button
          type="button"
          className="rounded-2xl bg-accent px-8 py-4 font-display text-xl font-bold text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          Pick for me!
        </button>
      </div>
      <div className="mt-6">
        <MovieCard movie={EXAMPLE_MOVIE} />
      </div>
    </div>
  );
}
