"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { pickMovie, type PickError } from "@/client/api";
import { clearLastPick, loadLastPick, saveLastPick } from "@/client/last-pick";
import { MovieCard } from "@/components/movie-card";
import { MovieCardSkeleton } from "@/components/movie-card-skeleton";
import type { MovieDetails } from "@/core/movie";

/** What the area below the button shows after a pick. */
type Outcome =
  { kind: "movie"; movie: MovieDetails } | { kind: "error"; error: PickError };

type PickerState =
  | { status: "idle" }
  // A quick pick keeps showing the previous outcome; a slow one a skeleton.
  | { status: "loading"; previous: Outcome | null; slow: boolean }
  | { status: "done"; outcome: Outcome };

/** After this long, a pick counts as slow and the skeleton appears. */
const SLOW_AFTER_MS = 300;

/**
 * Which button started a pick. After the result arrives:
 * - "top" ("Pick for me!"): nothing moves, focus stays on the button;
 * - "bottom" ("Pick another"): scroll to the result and focus it;
 * - "retry" ("Try again"): focus the result; it's already in view.
 */
type PickSource = "top" | "bottom" | "retry";

const ERROR_MESSAGES: Record<PickError, string> = {
  "pool-unavailable":
    "The movie list isn't ready right now. Please try again in a minute.",
  "tmdb-unavailable": "We couldn't reach the movie database. Please try again.",
  offline: "You seem to be offline. Check your connection and try again.",
  timeout: "This is taking too long. Please try again.",
  unknown: "Something went wrong. Please try again.",
};

export function Picker() {
  const [state, setState] = useState<PickerState>({ status: "idle" });
  const slowTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const loading = state.status === "loading";
  const resultArea = useRef<HTMLDivElement>(null);
  const pickedFrom = useRef<PickSource>("top");

  // Don't leave the timer running if the page goes away mid-pick.
  useEffect(() => () => clearTimeout(slowTimer.current), []);

  // After a refresh, bring back this tab's last pick. The server can't know
  // it, so this runs in the browser, right after the page loads.
  useEffect(() => {
    const movie = loadLastPick();
    if (movie === null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only storage after hydration
    setState((current) =>
      current.status === "idle"
        ? { status: "done", outcome: { kind: "movie", movie } }
        : current,
    );
  }, []);

  // Once a result is on screen, scroll to it and/or focus it, depending on
  // which button started the pick (see PickSource).
  useEffect(() => {
    if (state.status !== "done" || pickedFrom.current === "top") return;
    const source = pickedFrom.current;
    pickedFrom.current = "top";
    const area = resultArea.current;
    if (area === null) return;
    if (source === "bottom") {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      area.scrollIntoView({
        behavior: reduceMotion ? "instant" : "smooth",
        block: "start",
      });
    }
    // The card's title or the error message: both have tabIndex={-1}, which
    // lets code focus them without adding them to the Tab order.
    area
      .querySelector<HTMLElement>('[tabindex="-1"]')
      ?.focus({ preventScroll: true });
  }, [state]);

  async function pick(source: PickSource) {
    if (loading) return;
    pickedFrom.current = source;
    setState((current) => ({
      status: "loading",
      previous: current.status === "done" ? current.outcome : null,
      slow: false,
    }));
    slowTimer.current = setTimeout(() => {
      setState((current) =>
        current.status === "loading" ? { ...current, slow: true } : current,
      );
    }, SLOW_AFTER_MS);

    const result = await pickMovie();

    clearTimeout(slowTimer.current);
    if (result.ok) saveLastPick(result.movie);
    else clearLastPick();
    setState({
      status: "done",
      outcome: result.ok
        ? { kind: "movie", movie: result.movie }
        : { kind: "error", error: result.error },
    });
  }

  const shown =
    state.status === "done"
      ? state.outcome
      : state.status === "loading" && !state.slow
        ? state.previous
        : null;

  const showPickAnother =
    state.status === "loading"
      ? state.previous?.kind === "movie"
      : shown?.kind === "movie";

  return (
    <>
      <div className="flex flex-col items-center gap-3 text-center md:flex-row md:justify-center md:gap-6">
        <h1 className="text-muted md:text-lg">
          Can&apos;t decide? Let us pick.
        </h1>
        <PickButton
          label="Pick for me!"
          loading={loading}
          onClick={() => pick("top")}
        />
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement(state)}
      </p>

      {(shown || (state.status === "loading" && state.slow)) && (
        <div ref={resultArea} className="mt-6 scroll-mt-4">
          {state.status === "loading" && state.slow ? (
            <MovieCardSkeleton />
          ) : shown?.kind === "movie" ? (
            <FadeIn key={shown.movie.tmdbId}>
              <MovieCard movie={shown.movie} />
            </FadeIn>
          ) : shown?.kind === "error" ? (
            <FadeIn key={shown.error}>
              <PickErrorPanel
                message={ERROR_MESSAGES[shown.error]}
                onRetry={() => pick("retry")}
                loading={loading}
              />
            </FadeIn>
          ) : null}
        </div>
      )}

      {/* On phones the top button is far away once you've read the card. */}
      {showPickAnother && (
        <div className="mt-4 md:hidden">
          <PickButton
            label="Pick another"
            loading={loading}
            onClick={() => pick("bottom")}
            className="w-full justify-center"
          />
        </div>
      )}
    </>
  );
}

/** What screen readers hear when the state changes. */
function announcement(state: PickerState): string {
  if (state.status === "loading") return "Picking a movie…";
  if (state.status === "idle") return "";
  const { outcome } = state;
  if (outcome.kind === "error") return ERROR_MESSAGES[outcome.error];
  const { title, year } = outcome.movie;
  return year === null ? `Picked: ${title}` : `Picked: ${title}, ${year}`;
}

function FadeIn({ children }: { children: ReactNode }) {
  return (
    <div className="transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0">
      {children}
    </div>
  );
}

function PickButton({
  label,
  loading,
  onClick,
  className = "",
}: {
  label: string;
  loading: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    // aria-disabled, not disabled: a disabled button would lose the keyboard
    // focus, and focus should stay here for the next pick.
    <button
      type="button"
      onClick={onClick}
      aria-disabled={loading}
      className={`flex items-center gap-3 rounded-2xl bg-accent px-8 py-4 font-display text-xl font-bold text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent aria-disabled:cursor-wait ${className}`}
    >
      {loading && <Spinner />}
      {loading ? "Picking…" : label}
    </button>
  );
}

function PickErrorPanel({
  message,
  onRetry,
  loading,
}: {
  message: string;
  onRetry: () => void;
  loading: boolean;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 text-center">
      <p tabIndex={-1} className="font-semibold text-danger focus:outline-none">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        aria-disabled={loading}
        className="mt-4 rounded-xl border-2 border-accent px-6 py-2.5 font-semibold text-accent hover:bg-accent hover:text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-disabled:cursor-wait"
      >
        Try again
      </button>
    </div>
  );
}

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 animate-spin motion-reduce:animate-none"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeOpacity="0.3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
