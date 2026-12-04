import { describe, expect, it } from "vitest";
import { normalizeTitle } from "./titles";

describe("normalizeTitle", () => {
  it.each([
    ["Heat", "heat"],
    ["  The   Godfather  ", "the godfather"],
    ["Amélie", "amelie"],
    ["Léon: The Professional", "leon the professional"],
    ["Salò, or the 120 Days of Sodom", "salo or the 120 days of sodom"],
    ["Ocean's Eleven", "oceans eleven"],
    ["Schindler’s List", "schindlers list"],
    ["Fast & Furious", "fast and furious"],
    ["WALL·E", "wall e"],
    [
      "Star Wars: Episode II –\u00a0Attack of the Clones",
      "star wars episode ii attack of the clones",
    ],
    ["Ο Θίασος", "ο θιασος"],
    ["千と千尋の神隠し", "千と千尋の神隠し"],
  ])("normalizes %j to %j", (input, expected) => {
    expect(normalizeTitle(input)).toBe(expected);
  });

  it.each([
    ["Amélie", "AMELIE"],
    ["Ocean's Eleven", "Oceans Eleven"],
    ["Fast & Furious", "Fast and Furious"],
    ["Mr. Smith Goes to Washington", "Mr Smith Goes to Washington"],
  ])("gives %j and %j the same key", (a, b) => {
    expect(normalizeTitle(a)).toBe(normalizeTitle(b));
  });

  it("keeps titles that differ by a word apart", () => {
    expect(normalizeTitle("The Thing")).not.toBe(normalizeTitle("Thing"));
  });

  it("returns an empty string when only punctuation is left", () => {
    expect(normalizeTitle("?!")).toBe("");
  });
});
