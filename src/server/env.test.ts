import { describe, expect, it, vi } from "vitest";
import { parseServerEnv } from "./env";

// "server-only" deliberately throws outside the Next.js server. Tests run in
// plain Node, so we replace it with an empty module here.
vi.mock("server-only", () => ({}));

describe("parseServerEnv", () => {
  it("returns the token when it is set", () => {
    expect(parseServerEnv({ TMDB_READ_TOKEN: "abc123" })).toEqual({
      TMDB_READ_TOKEN: "abc123",
    });
  });

  it("ignores variables it doesn't need", () => {
    expect(
      parseServerEnv({ TMDB_READ_TOKEN: "abc123", HOME: "/home/rafiki" }),
    ).toEqual({ TMDB_READ_TOKEN: "abc123" });
  });

  it.each([
    [{}, "TMDB_READ_TOKEN is missing"],
    [{ TMDB_READ_TOKEN: "" }, "TMDB_READ_TOKEN is empty"],
  ])("throws a readable error for %j", (source, message) => {
    expect(() => parseServerEnv(source)).toThrow(message);
  });
});
