import { describe, expect, it } from "vitest";
import { imdbUrl, letterboxdUrl, trailerSearchUrl, youtubeUrl } from "./links";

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

describe("trailerSearchUrl", () => {
  it("searches YouTube for the title, the year and the word trailer", () => {
    expect(trailerSearchUrl("Se7en", 1995)).toBe(
      "https://www.youtube.com/results?search_query=Se7en+1995+trailer",
    );
  });

  it("leaves out the year when it is unknown", () => {
    expect(trailerSearchUrl("Se7en", null)).toBe(
      "https://www.youtube.com/results?search_query=Se7en+trailer",
    );
  });

  it("encodes characters that have a meaning in URLs", () => {
    expect(trailerSearchUrl("Fast & Furious", 2009)).toBe(
      "https://www.youtube.com/results?search_query=Fast+%26+Furious+2009+trailer",
    );
  });

  it("encodes accented letters", () => {
    expect(trailerSearchUrl("Amélie", 2001)).toBe(
      "https://www.youtube.com/results?search_query=Am%C3%A9lie+2001+trailer",
    );
  });
});

describe("youtubeUrl", () => {
  it("links to the YouTube video", () => {
    expect(youtubeUrl("znmZoVkCjpI")).toBe(
      "https://www.youtube.com/watch?v=znmZoVkCjpI",
    );
  });

  it.each([
    ["no key", null],
    ["an empty string", ""],
    ["a key that is too short", "znmZoVk"],
    ["a key with other characters", "znmZoVkCjp?"],
  ])("returns null for %s", (_case, key) => {
    expect(youtubeUrl(key)).toBeNull();
  });
});
