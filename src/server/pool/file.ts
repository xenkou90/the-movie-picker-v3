import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { poolFileSchema, type PoolFile } from "./schema";

/** Where the sync script writes the pool and the server reads it. */
export const POOL_PATH = "data/pool.json";

/**
 * Reads and validates a pool file. Returns null when the file doesn't exist;
 * throws when it exists but isn't a valid pool.
 */
export async function readPoolFile(path: string): Promise<PoolFile | null> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (isFileNotFound(error)) {
      return null;
    }
    throw error;
  }
  return poolFileSchema.parse(JSON.parse(text));
}

/**
 * Writes a pool file in one step: first to a temporary file, then renamed
 * into place, so a reader never sees a half-written pool.
 */
export async function writePoolFile(
  path: string,
  pool: PoolFile,
): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const temporaryPath = `${path}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(pool));
  await rename(temporaryPath, path);
}

function isFileNotFound(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
