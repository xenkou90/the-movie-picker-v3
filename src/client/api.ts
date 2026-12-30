import type { MovieDetails } from "@/core/movie";

/** Why a pick failed. The UI turns each code into a message. */
export type PickError =
  "pool-unavailable" | "tmdb-unavailable" | "offline" | "timeout" | "unknown";

export type PickResult =
  { ok: true; movie: MovieDetails } | { ok: false; error: PickError };

/** How long a pick may take before we give up. */
const PICK_TIMEOUT_MS = 10_000;

/**
 * Asks our API for a random movie. Never throws: every outcome, including a
 * network failure or a timeout, comes back as a `PickResult`.
 */
export async function pickMovie(
  fetchFn: typeof fetch = fetch,
  timeoutMs: number = PICK_TIMEOUT_MS,
): Promise<PickResult> {
  let response: Response;
  try {
    response = await fetchFn("/api/v1/pick", {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const timedOut =
      error instanceof DOMException && error.name === "TimeoutError";
    return { ok: false, error: timedOut ? "timeout" : "offline" };
  }

  const body: unknown = await response.json().catch(() => null);

  if (response.ok) {
    return isMovie(body)
      ? { ok: true, movie: body }
      : { ok: false, error: "unknown" };
  }
  return { ok: false, error: apiErrorCode(body) };
}

/** Our own API sends MovieDetails; a quick check guards against surprises. */
export function isMovie(body: unknown): body is MovieDetails {
  return (
    typeof body === "object" &&
    body !== null &&
    "tmdbId" in body &&
    typeof body.tmdbId === "number" &&
    "title" in body &&
    typeof body.title === "string"
  );
}

function apiErrorCode(body: unknown): PickError {
  const error =
    typeof body === "object" && body !== null && "error" in body
      ? body.error
      : null;
  return error === "pool-unavailable" || error === "tmdb-unavailable"
    ? error
    : "unknown";
}
