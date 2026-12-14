import { getServerEnv } from "@/server/env";
import { buildPool } from "@/server/pool/build";
import { POOL_PATH, readPoolFile, writePoolFile } from "@/server/pool/file";
import { createTmdbClient } from "@/server/tmdb/client";

// The pool's definition: every film from these years with enough votes and
// a feature-length runtime. Change a number here and run the sync again.
const FIRST_YEAR = 1920;
const MIN_VOTES = 200;
const MIN_RUNTIME = 40;

async function main(): Promise<void> {
  const startedAt = Date.now();
  const { TMDB_READ_TOKEN } = getServerEnv();
  const lastYear = new Date().getFullYear();

  const previous = (await readPoolFile(POOL_PATH))?.movies ?? [];
  console.log(
    `Syncing ${FIRST_YEAR}–${lastYear}. Previous pool: ${previous.length} movies.`,
  );

  const result = await buildPool({
    client: createTmdbClient(TMDB_READ_TOKEN),
    firstYear: FIRST_YEAR,
    lastYear,
    minVotes: MIN_VOTES,
    minRuntime: MIN_RUNTIME,
    previous,
    log: console.log,
  });

  await writePoolFile(POOL_PATH, {
    version: 1,
    generatedAt: new Date().toISOString(),
    movies: result.movies,
  });

  console.log("\nMovies per decade:");
  for (const [decade, count] of countByDecade(result.movies)) {
    console.log(`  ${decade}s: ${count}`);
  }
  const minutes = ((Date.now() - startedAt) / 60_000).toFixed(1);
  console.log(
    `\nWrote ${result.movies.length} movies to ${POOL_PATH} in ${minutes} min.`,
  );
  console.log(
    `Left out ${result.excluded} adult or softcore films. Fetched ${result.detailsFetched} IMDb IDs.`,
  );
}

function countByDecade(
  movies: readonly { year: number }[],
): Map<number, number> {
  const counts = new Map<number, number>();
  for (const { year } of [...movies].sort((a, b) => a.year - b.year)) {
    const decade = Math.floor(year / 10) * 10;
    counts.set(decade, (counts.get(decade) ?? 0) + 1);
  }

  return counts;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
