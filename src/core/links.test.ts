import { describe, expect, it } from "vitest";
import { imdbUrl, letterboxdUrl } from "./links";

describe("imdbUrl", () => {
  it("links to the film's IMDb page", () => {
    expect(imdbUrl("tt0114369")).toBe("https://www.imdb.com/title/tt0114369/");
  });

  it.each([
    ["no ID", null],
    ["an empty string", ""],
    ["an ID without the tt prefix", "0114369"],
    ["an ID with extra characters", "tt0114369/../x"],
  ])("returns null for %s", (_case, imdbId) => {
    expect(imdbUrl(imdbId)).toBeNull();
  });
});

describe("letterboxdUrl", () => {
  it("links to Letterboxd's TMDB lookup, which redirects to the film", () => {
    expect(letterboxdUrl(807)).toBe("https://letterboxd.com/tmdb/807");
  });
});
