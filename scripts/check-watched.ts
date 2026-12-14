import { readFile } from "node:fs/promises";
import { parseWatchedCsv } from "@/core/csv/parse";
import { matchWatched } from "@/core/match";
import { POOL_PATH, readPoolFile } from "@/server/pool/file";

/** Shows how a watched-list CSV matches the current pool. */
async function main(): Promise<void> {
  const csvPath = process.argv[2];
  if (csvPath === undefined) {
    console.error("Usage: npm run check-watched -- path/to/watched.csv");
    process.exitCode = 1;
    return;
  }

  const pool = await readPoolFile(POOL_PATH);
  if (pool === null) {
    console.error(`No pool at ${POOL_PATH}. Run npm run sync first.`);
    process.exitCode = 1;
    return;
  }

  const parsed = parseWatchedCsv(await readFile(csvPath, "utf8"));
  if (!parsed.ok) {
    console.error(`Couldn't read the CSV: ${parsed.error}`);
    process.exitCode = 1;
    return;
  }

  const watched = matchWatched(pool.movies, parsed.entries);
  const unwatched = pool.movies.length - watched.size;
  const percent = (count: number) =>
    `${Math.round((count / pool.movies.length) * 100)}%`;

  console.log(
    `CSV: ${parsed.entries.length} movies (${parsed.format}), ${parsed.skippedRows} rows skipped.`,
  );
  console.log(
    `Pool: ${pool.movies.length} movies, synced ${pool.generatedAt}.`,
  );
  console.log(
    `Already watched: ${watched.size} (${percent(watched.size)} of the pool).`,
  );
  console.log(`Left to pick from: ${unwatched} (${percent(unwatched)}).`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
