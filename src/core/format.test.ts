import { describe, expect, it } from "vitest";
import { formatRating, formatRuntime, titleWithYear } from "./format";

describe("formatRuntime", () => {
  it.each([
    [127, "127 min"],
    [40, "40 min"],
  ])("formats %i minutes as %s", (minutes, expected) => {
    expect(formatRuntime(minutes)).toBe(expected);
  });

  it.each([
    ["no runtime", null],
    ["zero", 0],
    ["a negative number", -5],
    ["a fraction", 90.5],
  ])("returns null for %s", (_case, minutes) => {
    expect(formatRuntime(minutes)).toBeNull();
  });
});

describe("formatRating", () => {
  it.each([
    [8.4, "8.4"],
    [7, "7.0"],
    [10, "10.0"],
  ])("formats %s as %s", (rating, expected) => {
    expect(formatRating(rating)).toBe(expected);
  });

  it.each([
    ["no rating", null],
    ["zero (no votes)", 0],
    ["a number above 10", 11],
  ])("returns null for %s", (_case, rating) => {
    expect(formatRating(rating)).toBeNull();
  });
});

describe("titleWithYear", () => {
  it("adds the year in brackets", () => {
    expect(titleWithYear("Se7en", 1995)).toBe("Se7en (1995)");
  });

  it("uses the title alone when the year is unknown", () => {
    expect(titleWithYear("Se7en", null)).toBe("Se7en");
  });
});
