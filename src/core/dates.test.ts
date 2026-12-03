import { describe, expect, it } from "vitest";
import { formatReleaseDate } from "./dates";

describe("formatReleaseDate", () => {
  it("formats an ISO date as DD MON YYYY", () => {
    expect(formatReleaseDate("2017-12-13")).toBe("13 DEC 2017");
  });

  it("keeps the leading zero on single-digit days", () => {
    expect(formatReleaseDate("1979-05-07")).toBe("07 MAY 1979");
  });

  it("returns null for an empty string", () => {
    expect(formatReleaseDate("")).toBeNull();
  });

  it("returns null for a date in another format", () => {
    expect(formatReleaseDate("13/12/2017")).toBeNull();
  });

  it("returns null for a month that does not exist", () => {
    expect(formatReleaseDate("2017-13-01")).toBeNull();
  });
});
