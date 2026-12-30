import { describe, expect, it } from "vitest";
import type { MovieDetails } from "@/core/movie";
import { clearLastPick, loadLastPick, saveLastPick } from "./last-pick";

const SE7EN: MovieDetails = {
  tmdbId: 807,
  imdbId: "tt0114369",
  title: "Se7en",
  originalTitle: null,
  overview: "Two homicide detectives are on a desperate hunt.",
  releaseDate: "1995-09-22",
  year: 1995,
  runtime: 127,
  genres: ["Crime"],
  rating: 8.4,
  posterPath: "/191nKfP0ehp3uIvWqgPbFmI4lv9.jpg",
  trailerKey: "vr3UZ-axauU",
};

/** A Storage that keeps its items in memory, like sessionStorage in a tab. */
function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    key: (index) => [...items.keys()][index] ?? null,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
    clear: () => items.clear(),
  };
}

/** A Storage that refuses everything, like a browser with storage blocked. */
function blockedStorage(): Storage {
  const refuse = () => {
    throw new DOMException("Storage is blocked", "SecurityError");
  };
  return {
    length: 0,
    key: refuse,
    getItem: refuse,
    setItem: refuse,
    removeItem: refuse,
    clear: refuse,
  };
}

describe("last pick", () => {
  it("finds nothing before the first pick", () => {
    expect(loadLastPick(memoryStorage())).toBeNull();
  });

  it("brings back the saved movie", () => {
    const storage = memoryStorage();

    saveLastPick(SE7EN, storage);

    expect(loadLastPick(storage)).toEqual(SE7EN);
  });

  it("forgets the movie when cleared", () => {
    const storage = memoryStorage();
    saveLastPick(SE7EN, storage);

    clearLastPick(storage);

    expect(loadLastPick(storage)).toBeNull();
  });

  it.each([
    ["data that isn't JSON", "{not json"],
    ["JSON that isn't a movie", JSON.stringify({ hello: "world" })],
  ])("ignores %s", (_case, saved) => {
    const storage = memoryStorage();
    saveLastPick(SE7EN, storage);
    // Overwrite whatever was saved under the same key with broken data.
    storage.setItem(storage.key(0) ?? "", saved);

    expect(loadLastPick(storage)).toBeNull();
  });

  it("never throws when storage is blocked", () => {
    const storage = blockedStorage();

    expect(() => saveLastPick(SE7EN, storage)).not.toThrow();
    expect(() => clearLastPick(storage)).not.toThrow();
    expect(loadLastPick(storage)).toBeNull();
  });

  it("finds nothing where there is no browser storage at all", () => {
    // Tests run in Node, which has no window, like the server.
    expect(loadLastPick()).toBeNull();
  });
});
