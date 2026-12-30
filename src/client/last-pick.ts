import type { MovieDetails } from "@/core/movie";
import { isMovie } from "./api";

/** Where the tab keeps its last pick, so a refresh doesn't lose it. */
const KEY = "movie-picker:last-pick";

/*
 * Browser storage can be missing (on the server), blocked (some private
 * modes) or full. None of that should ever break the picker, so every
 * function here swallows storage errors: at worst, a refresh shows the
 * button again.
 */

export function saveLastPick(movie: MovieDetails, storage?: Storage): void {
  try {
    (storage ?? window.sessionStorage).setItem(KEY, JSON.stringify(movie));
  } catch {
    // Not saved: a refresh will start fresh.
  }
}

export function loadLastPick(storage?: Storage): MovieDetails | null {
  try {
    const saved = (storage ?? window.sessionStorage).getItem(KEY);
    if (saved === null) return null;
    const value: unknown = JSON.parse(saved);
    return isMovie(value) ? value : null;
  } catch {
    return null;
  }
}

export function clearLastPick(storage?: Storage): void {
  try {
    (storage ?? window.sessionStorage).removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
