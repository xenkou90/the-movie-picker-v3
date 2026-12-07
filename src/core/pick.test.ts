import { describe, expect, it } from "vitest";
import { pickRandom } from "./pick";
import type { PoolMovie } from "./pool";

function movie(tmdbId: number): PoolMovie {
  return {
    tmdbId,
    imdbId: null,
    title: `Movie ${tmdbId}`,
    originalTitle: null,
    year: 2000,
  };
}

const POOL = [movie(1), movie(2), movie(3), movie(4)];

describe("pickRandom", () => {
  it.each([
    [0, 1],
    [0.3, 2],
    [0.5, 3],
    [0.999, 4],
  ])("turns the random number %s into movie %s", (randomNumber, tmdbId) => {
    const picked = pickRandom(POOL, new Set(), () => randomNumber);
    expect(picked?.tmdbId).toBe(tmdbId);
  });

  it("only picks from movies that aren't watched", () => {
    const picked = pickRandom(POOL, new Set([1, 2, 4]), () => 0);
    expect(picked?.tmdbId).toBe(3);
  });

  it("returns null when every movie has been watched", () => {
    expect(pickRandom(POOL, new Set([1, 2, 3, 4]))).toBeNull();
  });

  it("returns null for an empty pool", () => {
    expect(pickRandom([])).toBeNull();
  });

  it("never picks a watched movie with real random numbers", () => {
    const watched = new Set([1, 3]);
    for (let i = 0; i < 1000; i++) {
      const picked = pickRandom(POOL, watched);
      expect([2, 4]).toContain(picked?.tmdbId);
    }
  });
});
