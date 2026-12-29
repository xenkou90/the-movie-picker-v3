import { z } from "zod";

// These schemas mirror TMDB's responses (snake_case and all), but only the
// fields we use. Zod drops every other field, so TMDB adding new ones never
// breaks us. Converting to our own types happens where the data is used.
export const tmdbDiscoverMovieSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  original_title: z.string(),
  release_date: z.string(),
  vote_count: z.number(),
  adult: z.boolean(),
  softcore: z.boolean().default(false),
});
export const tmdbDiscoverPageSchema = z.object({
  page: z.number().int(),
  total_pages: z.number().int(),
  total_results: z.number().int(),
  results: z.array(tmdbDiscoverMovieSchema),
});

export const tmdbVideoSchema = z.object({
  iso_639_1: z.string().nullable(),
  key: z.string(),
  site: z.string(),
  type: z.string(),
  official: z.boolean(),
  published_at: z.string(),
});

export const tmdbMovieDetailsSchema = z.object({
  id: z.number().int().positive(),
  imdb_id: z.string().nullable(),
  title: z.string(),
  original_title: z.string(),
  overview: z.string(),
  release_date: z.string(),
  runtime: z.number().nullable(),
  genres: z.array(z.object({ id: z.number().int(), name: z.string() })),
  poster_path: z.string().nullable(),
  vote_average: z.number(),
  vote_count: z.number(),
  // Only there when asked for (append_to_response=videos). A broken list
  // becomes undefined, so it can never break the details themselves.
  videos: z
    .object({ results: z.array(tmdbVideoSchema) })
    .optional()
    .catch(undefined),
});

export type TmdbDiscoverMovie = z.infer<typeof tmdbDiscoverMovieSchema>;
export type TmdbDiscoverPage = z.infer<typeof tmdbDiscoverPageSchema>;
export type TmdbMovieDetails = z.infer<typeof tmdbMovieDetailsSchema>;
export type TmdbVideo = z.infer<typeof tmdbVideoSchema>;
