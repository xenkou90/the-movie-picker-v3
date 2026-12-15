import { mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PoolMovie } from "@/core/pool";
import { writePoolFile } from "./file";
import { createPoolStore } from "./store";

vi.mock("server-only", () => ({}));

function movie(tmdbId: number, title: string): PoolMovie {
  return { tmdbId, imdbId: null, title, originalTitle: null, year: 2000 };
}

let folder: string;
let path: string;
let fileTime = Date.parse("2026-12-01T00:00:00Z");

/** Writes a pool file and gives it a new modification time. */
async function writePool(movies: PoolMovie[]): Promise<void> {
  await writePoolFile(path, {
    version: 1,
    generatedAt: new Date(fileTime).toISOString(),
    movies,
  });
  fileTime += 60_000;
  await utimes(path, new Date(fileTime), new Date(fileTime));
}

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "pool-store-test-"));
  path = join(folder, "pool.json");
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(folder, { recursive: true, force: true });
});

describe("createPoolStore", () => {
  it("returns null when there is no pool file yet", async () => {
    await expect(createPoolStore(path).get()).resolves.toBeNull();
  });

  it("loads the pool with a lookup by TMDB ID", async () => {
    await writePool([movie(807, "Se7en"), movie(949, "Heat")]);

    const pool = await createPoolStore(path).get();

    expect(pool?.movies).toHaveLength(2);
    expect(pool?.byId.get(949)?.title).toBe("Heat");
  });

  it("reuses the loaded pool while the file is unchanged", async () => {
    await writePool([movie(807, "Se7en")]);
    const store = createPoolStore(path);

    const first = await store.get();
    const second = await store.get();

    expect(second).toBe(first);
  });

  it("loads the file once when requests arrive at the same time", async () => {
    await writePool([movie(807, "Se7en")]);
    const store = createPoolStore(path);

    const [a, b, c] = await Promise.all([
      store.get(),
      store.get(),
      store.get(),
    ]);

    expect(b).toBe(a);
    expect(c).toBe(a);
  });

  it("picks up a new file after the sync replaces it", async () => {
    await writePool([movie(807, "Se7en")]);
    const store = createPoolStore(path);
    await store.get();

    await writePool([movie(807, "Se7en"), movie(949, "Heat")]);

    expect((await store.get())?.movies).toHaveLength(2);
  });

  it("keeps the previous pool when the new file is broken", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    await writePool([movie(807, "Se7en")]);
    const store = createPoolStore(path);
    const before = await store.get();

    await writeFile(path, "{ this is not JSON");
    fileTime += 60_000;
    await utimes(path, new Date(fileTime), new Date(fileTime));

    expect(await store.get()).toBe(before);
    expect(await store.get()).toBe(before);
    expect(consoleError).toHaveBeenCalledOnce();
  });
});
