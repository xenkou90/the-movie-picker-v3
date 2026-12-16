import "server-only";
import { getServerEnv } from "@/server/env";
import { poolStore } from "@/server/pool/store";
import { createTmdbClient, type TmdbClient } from "@/server/tmdb/client";
import type { ApiDependencies } from "./handlers";

let tmdbClient: TmdbClient | null = null;

/** The real dependencied the route files pass to the handlers. */
export const apiDependencies: ApiDependencies = {
  pool: poolStore,
  tmdb: () => {
    tmdbClient ??= createTmdbClient(getServerEnv().TMDB_READ_TOKEN);
    return tmdbClient;
  },
};
