import { describe, expect, it } from "vitest";
import { parseWatchedCsv } from "./parse";

const LETTERBOXD_CSV = `Date,Name,Year,Letterboxd URI
2024-01-05,Heat,1995,https://boxd.it/2aHi
2024-01-06,"Salò, or the 120 Days of Sodom",1975,https://boxd.it/1Zxu
`;

const IMDB_CSV = `Const,Your Rating,Date Rated,Title,Original Title,URL,Title Type,IMDb Rating,Runtime (mins),Year,Genres,Num Votes,Release Date,Directors
tt0113277,9,2026-11-20,Heat,Heat,https://www.imdb.com/title/tt0113277/,Movie,8.3,170,1995,"Action, Crime, Drama",750000,1995-12-15,Michael Mann
tt0211915,8,2026-11-21,Amélie,Le fabuleux destin d'Amélie Poulain,https://www.imdb.com/title/tt0211915/,Movie,8.3,122,2001,"Comedy, Romance",800000,2001-04-25,Jean-Pierre Jeunet
`;

describe("parseWatchedCsv", () => {
  it("reads a Letterboxd export, including titles with commas", () => {
    expect(parseWatchedCsv(LETTERBOXD_CSV)).toEqual({
      ok: true,
      format: "letterboxd",
      entries: [
        { title: "Heat", year: 1995, imdbId: null },
        { title: "Salò, or the 120 Days of Sodom", year: 1975, imdbId: null },
      ],
      skippedRows: 0,
    });
  });

  it("reads an IMDb export with its IDs", () => {
    expect(parseWatchedCsv(IMDB_CSV)).toEqual({
      ok: true,
      format: "imdb",
      entries: [
        { title: "Heat", year: 1995, imdbId: "tt0113277" },
        { title: "Amélie", year: 2001, imdbId: "tt0211915" },
      ],
      skippedRows: 0,
    });
  });

  it("reads a semicolon-separated file, as saved by Excel in Greece", () => {
    const result = parseWatchedCsv("Title;Year\nHeat;1995\nAlien;1979\n");
    expect(result).toMatchObject({ ok: true, format: "custom" });
    expect(result.ok && result.entries).toHaveLength(2);
  });

  it("reads a file without a header row, including its first line", () => {
    const result = parseWatchedCsv("Heat,1995\nAlien,1979\n");
    expect(result.ok && result.entries.map((entry) => entry.title)).toEqual([
      "Heat",
      "Alien",
    ]);
  });

  it("handles Windows line endings and a byte-order mark", () => {
    expect(parseWatchedCsv("\uFEFFName,Year\r\nHeat,1995\r\n")).toMatchObject({
      ok: true,
      entries: [{ title: "Heat", year: 1995 }],
    });
  });

  it("keeps rows without a year, but skips rows with an unreadable year or no title", () => {
    const result = parseWatchedCsv(
      "Name,Year\nHeat,\nAlien,197x\n,1979\nPlaytime,1967\n",
    );
    expect(result).toEqual({
      ok: true,
      format: "custom",
      entries: [
        { title: "Heat", year: null, imdbId: null },
        { title: "Playtime", year: 1967, imdbId: null },
      ],
      skippedRows: 2,
    });
  });

  it("removes duplicates but keeps the same title from different years", () => {
    const result = parseWatchedCsv(
      "Name,Year\nScarface,1983\nScarface,1983\nScarface,1932\n",
    );
    expect(result.ok && result.entries).toEqual([
      { title: "Scarface", year: 1983, imdbId: null },
      { title: "Scarface", year: 1932, imdbId: null },
    ]);
  });

  it("ignores blank lines without counting them as skipped", () => {
    expect(parseWatchedCsv("Name,Year\n\nHeat,1995\n\n\n")).toMatchObject({
      ok: true,
      skippedRows: 0,
    });
  });

  it.each([
    ["", "empty-file"],
    ["\n\n", "empty-file"],
    ["foo,bar\n1,2\n", "no-title-column"],
    ["Name,Year\n", "no-movies"],
    ["Name,Year\n,1995\n", "no-movies"],
  ])("returns an error for %j", (text, error) => {
    expect(parseWatchedCsv(text)).toEqual({ ok: false, error });
  });
});
