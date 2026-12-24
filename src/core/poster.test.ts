import { describe, expect, it } from "vitest";
import { posterSrcSet, posterUrl } from "./poster";

const PATH = "/abc123.jpg";

describe("posterUrl", () => {
  it.each([
    [342, "https://image.tmdb.org/t/p/w342/abc123.jpg"],
    [500, "https://image.tmdb.org/t/p/w500/abc123.jpg"],
    [780, "https://image.tmdb.org/t/p/w780/abc123.jpg"],
  ] as const)("builds the %i px wide poster URL", (width, expected) => {
    expect(posterUrl(PATH, width)).toBe(expected);
  });
});

describe("posterSrcSet", () => {
  it("lists every poster width, smallest first, for the browser to choose", () => {
    expect(posterSrcSet(PATH)).toBe(
      "https://image.tmdb.org/t/p/w342/abc123.jpg 342w, " +
        "https://image.tmdb.org/t/p/w500/abc123.jpg 500w, " +
        "https://image.tmdb.org/t/p/w780/abc123.jpg 780w",
    );
  });
});
