import { describe, expect, it } from "vitest";
import { detectColumns } from "./columns";

const IMDB_RATINGS_HEADER = [
  "Const",
  "Your Rating",
  "Date Rated",
  "Title",
  "Original Title",
  "URL",
  "Title Type",
  "IMDb Rating",
  "Runtime (mins)",
  "Year",
  "Genres",
  "Num Votes",
  "Release Date",
  "Directors",
];

describe("detectColumns", () => {
  it("recognises a Letterboxd export", () => {
    expect(detectColumns(["Date", "Name", "Year", "Letterboxd URI"])).toEqual({
      format: "letterboxd",
      hasHeader: true,
      title: 1,
      year: 2,
      imdbId: null,
    });
  });

  it("ignores the invisible byte-order mark some programs add", () => {
    expect(
      detectColumns(["\uFEFFDate", "Name", "Year", "Letterboxd URI"]),
    ).toMatchObject({ format: "letterboxd", title: 1, year: 2 });
  });

  it("recognises an IMDb export and prefers Title over Original Title", () => {
    expect(detectColumns(IMDB_RATINGS_HEADER)).toEqual({
      format: "imdb",
      hasHeader: true,
      title: 3,
      year: 9,
      imdbId: 0,
    });
  });

  it("recognises a simple custom file", () => {
    expect(detectColumns(["Name", "Year"])).toEqual({
      format: "custom",
      hasHeader: true,
      title: 0,
      year: 1,
      imdbId: null,
    });
  });

  it("ignores case and surrounding spaces in header names", () => {
    expect(detectColumns(["  TITLE ", "year"])).toMatchObject({
      title: 0,
      year: 1,
    });
  });

  it("accepts a file with a title column but no year column", () => {
    expect(detectColumns(["Film"])).toMatchObject({ title: 0, year: null });
  });

  it("recognises a Title,Year file without a header row", () => {
    expect(detectColumns(["Heat", "1995"])).toEqual({
      format: "custom",
      hasHeader: false,
      title: 0,
      year: 1,
      imdbId: null,
    });
  });

  it.each([
    [["foo", "bar"]],
    [["Heat", "nineteen ninety-five"]],
    [["Heat", "1995", "extra"]],
    [[]],
  ])("returns null for %j", (row) => {
    expect(detectColumns(row)).toBeNull();
  });
});
