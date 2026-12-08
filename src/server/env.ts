import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  TMDB_READ_TOKEN: z
    .string({ error: "TMDB_READ_TOKEN is missing" })
    .min(1, { error: "TMDB_READ_TOKEN is empty" }),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Checks environment variables and returns them typed, or throws a readable error. */
export function parseServerEnv(
  source: Record<string, string | undefined>,
): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(
      `Invalid server environment. Copy .env.example to .env.local and fill it in.\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

let cached: ServerEnv | null = null;

/**
 * The server's environment, checked on first use. Reading it lazily (instead
 * of when this file loads) lets `npm run build` run without any secrets.
 */
export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
