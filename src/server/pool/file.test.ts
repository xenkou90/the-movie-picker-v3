import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readPoolFile, writePoolFile } from "./file";
import type { PoolFile } from "./schema";

const POOL: PoolFile = {
  version: 1,
  generatedAt: "2026-12-14T12:00:00.000Z",
  movies: [
    {
      tmdbId: 807,
      imdbId: "tt0114369",
      title: "Se7en",
      originalTitle: null,
      year: 1995,
    },
  ],
};

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "pool-test-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

describe("pool file", () => {
  it("reads back exactly what was written, creating missing folders", async () => {
    const path = join(folder, "data", "pool.json");
    await writePoolFile(path, POOL);
    await expect(readPoolFile(path)).resolves.toEqual(POOL);
  });

  it("leaves no temporary file behind", async () => {
    await writePoolFile(join(folder, "pool.json"), POOL);
    await expect(readdir(folder)).resolves.toEqual(["pool.json"]);
  });

  it("returns null when there is no pool file yet", async () => {
    await expect(
      readPoolFile(join(folder, "missing.json")),
    ).resolves.toBeNull();
  });

  it("throws when the file isn't a valid pool", async () => {
    const path = join(folder, "pool.json");
    await writeFile(path, JSON.stringify({ version: 2, movies: [] }));
    await expect(readPoolFile(path)).rejects.toThrow();
  });
});
