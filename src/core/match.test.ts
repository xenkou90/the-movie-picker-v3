import { describe, expect, it } from "vitest";
import type { WatchedEntry } from "./csv/parse";
import { matchWatched } from "./match";
import type { PoolMovie } from "./pool";

function movie(
  tmdbId: number,
  title: string,
  year: number,
  extra: Partial<PoolMovie> = {},
): PoolMovie {
  return { tmdbId, title, year, imdbId: null, originalTitle: null, ...extra };
}

const POOL = [
  movie(1, "Heat", 1995, { imdbId: "tt0113277" }),
  movie(2, "Heat", 1986),
  movie(3, "Scarface", 1932),
  movie(4, "Scarface", 1983),
  movie(5, "Amélie", 2001, {
    originalTitle: "Le fabuleux destin d'Amélie Poulain",
  }),
  movie(6, "Playtime", 1967),
  // Two different films with the same title and year: it happens.
  movie(7, "The Twin", 2010),
  movie(8, "The Twin", 2010),
];

function entry(
  title: string,
  year: number | null,
  imdbId: string | null = null,
): WatchedEntry {
  return { title, year, imdbId };
}

describe("matchWatched", () => {
  it("matches by IMDb ID, even when the title is written differently", () => {
    const watched = matchWatched(POOL, [
      entry("Heat (Director's Cut)", 1995, "tt0113277"),
    ]);
    expect(watched).toEqual(new Set([1]));
  });

  it("matches by title and year, ignoring accents and case", () => {
    expect(matchWatched(POOL, [entry("AMELIE", 2001)])).toEqual(new Set([5]));
  });

  it("keeps films with the same title from different years apart", () => {
    expect(matchWatched(POOL, [entry("Scarface", 1932)])).toEqual(new Set([3]));
  });

  it("matches the original title as well", () => {
    const watched = matchWatched(POOL, [
      entry("Le Fabuleux Destin d'Amélie Poulain", 2001),
    ]);
    expect(watched).toEqual(new Set([5]));
  });

  it("accepts a year that is off by one", () => {
    expect(matchWatched(POOL, [entry("Playtime", 1968)])).toEqual(new Set([6]));
  });

  it("matches a film without a year when its title is unique in the pool", () => {
    expect(matchWatched(POOL, [entry("Playtime", null)])).toEqual(new Set([6]));
  });

  it.each([
    [
      "a title shared by films from different years, without a year",
      entry("Heat", null),
    ],
    ["two films with the same title and year", entry("The Twin", 2010)],
    ["a year more than one year off", entry("Playtime", 1970)],
    ["a film that isn't in the pool", entry("Paddington 2", 2017)],
  ])("does not guess for %s", (_description, watchedEntry) => {
    expect(matchWatched(POOL, [watchedEntry])).toEqual(new Set());
  });

  it("returns each matched film once", () => {
    const watched = matchWatched(POOL, [
      entry("Heat", 1995, "tt0113277"),
      entry("Heat", 1995),
    ]);
    expect(watched).toEqual(new Set([1]));
  });
});
