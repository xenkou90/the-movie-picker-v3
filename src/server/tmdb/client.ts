import { z } from "zod";
import {
  tmdbDiscoverPageSchema,
  tmdbMovieDetailsSchema,
  type TmdbDiscoverPage,
  type TmdbMovieDetails,
} from "./schemas";

const TMDB_API_URL = "https://api.themoviedb.org/3";

export interface DiscoverQuery {
  year: number;
  page: number;
  minVotes: number;
  minRuntime: number;
}
export interface DetailsOptions {
  /** Also ask for the film's videos (trailers, teasers, clips...). */
  videos?: boolean;
}
export interface TmdbClient {
  discoverMovies(query: DiscoverQuery): Promise<TmdbDiscoverPage>;
  getMovieDetails(
    tmdbId: number,
    options?: DetailsOptions,
  ): Promise<TmdbMovieDetails>;
}

/** Thrown when TMDB answers with an error or with data we don't expect. */
export class TmdbError extends Error {
  readonly status: number;

  constructor(message: string, status: number, options?: ErrorOptions) {
    super(message, options);
    this.name = "TmdbError";
    this.status = status;
  }
}

/**
 * Creates a TMDB client. The token and `fetch` are passed in, so the same
 * client works in the Next.js server, in scripts and in tests.
 */
export function createTmdbClient(
  token: string,
  fetchFn: typeof fetch = fetch,
): TmdbClient {
  async function get<Schema extends z.ZodType>(
    path: string,
    params: Record<string, string | number>,
    schema: Schema,
  ): Promise<z.infer<Schema>> {
    const url = new URL(`${TMDB_API_URL}${path}`);
    for (const [name, value] of Object.entries({
      language: "en-US",
      ...params,
    })) {
      url.searchParams.set(name, String(value));
    }

    const response = await fetchFn(url.toString(), {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    if (!response.ok) {
      throw new TmdbError(
        `TMDB ${path} failed with status ${response.status}`,
        response.status,
      );
    }

    const result = schema.safeParse(await response.json());
    if (!result.success) {
      throw new TmdbError(
        `TMDB ${path} returned data in an unexpected shape`,
        response.status,
        { cause: result.error },
      );
    }
    return result.data;
  }

  return {
    discoverMovies: (query) =>
      get(
        "/discover/movie",
        {
          primary_release_year: query.year,
          sort_by: "vote_count.desc",
          "vote_count.gte": query.minVotes,
          "with_runtime.gte": query.minRuntime,
          include_adult: "false",
          include_video: "false",
          page: query.page,
        },
        tmdbDiscoverPageSchema,
      ),
    getMovieDetails: (tmdbId, options = {}) =>
      get(
        `/movie/${tmdbId}`,
        options.videos ? { append_to_response: "videos" } : {},
        tmdbMovieDetailsSchema,
      ),
  };
}
