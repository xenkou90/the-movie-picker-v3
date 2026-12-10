import { z } from "zod";
import type { PoolMovie } from "@/core/pool";

export const poolMovieSchema = z.object({
  tmdbId: z.number().int().positive(),
  imdbId: z.string().nullable(),
  title: z.string().min(1),
  originalTitle: z.string().nullable(),
  year: z.number().int(),
}) satisfies z.ZodType<PoolMovie>;

export const poolFileSchema = z.object({
  version: z.literal(1),
  generatedAt: z.iso.datetime(),
  movies: z.array(poolMovieSchema),
});

export type PoolFile = z.infer<typeof poolFileSchema>;
