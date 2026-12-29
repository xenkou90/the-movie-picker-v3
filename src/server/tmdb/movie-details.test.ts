import { describe, expect, it } from "vitest";
import type { MovieDetails } from "@/core/movie";
import { pickTrailerKey, toMovieDetails } from "./movie-details";
import type { TmdbMovieDetails, TmdbVideo } from "./schemas";

const HEAT: TmdbMovieDetails = {
  id: 949,
  imdb_id: "tt0113277",
  title: "Heat",
  original_title: "Heat",
  overview: "Obsessive master thief Neil McCauley leads a top-notch crew.",
  release_date: "1995-12-15",
  runtime: 170,
  genres: [
    { id: 80, name: "Crime" },
    { id: 18, name: "Drama" },
  ],
  poster_path: "/umSVjVdbVwtx5ryCA2QXL44Durm.jpg",
  vote_average: 7.9824,
  vote_count: 8993,
};

describe("toMovieDetails", () => {
  it("converts TMDB's details into our shape", () => {
    expect(toMovieDetails(HEAT)).toEqual<MovieDetails>({
      tmdbId: 949,
      imdbId: "tt0113277",
      title: "Heat",
      originalTitle: null,
      overview: "Obsessive master thief Neil McCauley leads a top-notch crew.",
      releaseDate: "1995-12-15",
      year: 1995,
      runtime: 170,
      genres: ["Crime", "Drama"],
      rating: 8,
      posterPath: "/umSVjVdbVwtx5ryCA2QXL44Durm.jpg",
      trailerKey: null,
    });
  });

  it("keeps the original title when it differs", () => {
    const amelie = toMovieDetails({
      ...HEAT,
      title: "Amélie",
      original_title: "Le Fabuleux Destin d'Amélie Poulain",
    });
    expect(amelie.originalTitle).toBe("Le Fabuleux Destin d'Amélie Poulain");
  });

  it("turns TMDB's empty values into null", () => {
    expect(
      toMovieDetails({
        ...HEAT,
        imdb_id: "",
        release_date: "",
        runtime: 0,
        vote_average: 0,
        vote_count: 0,
      }),
    ).toMatchObject({
      imdbId: null,
      releaseDate: null,
      year: null,
      runtime: null,
      rating: null,
    });
  });
});

/** A YouTube video in English, changed by `overrides`. */
function video(overrides: Partial<TmdbVideo>): TmdbVideo {
  return {
    iso_639_1: "en",
    key: "aaaaaaaaaaa",
    site: "YouTube",
    type: "Trailer",
    official: true,
    published_at: "2010-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("pickTrailerKey", () => {
  it("prefers an official trailer", () => {
    expect(
      pickTrailerKey([
        video({ key: "unofficial1", official: false }),
        video({ key: "official001" }),
      ]),
    ).toBe("official001");
  });

  it("picks the oldest of several official trailers", () => {
    expect(
      pickTrailerKey([
        video({ key: "rerelease4K", published_at: "2023-03-14T16:00:00.000Z" }),
        video({ key: "original195", published_at: "2014-02-28T19:27:44.000Z" }),
      ]),
    ).toBe("original195");
  });

  it.each([
    [
      "any trailer before an official teaser",
      [
        video({ key: "teaser00001", type: "Teaser" }),
        video({ key: "unofficial1", official: false }),
      ],
      "unofficial1",
    ],
    [
      "an official teaser when there is no trailer",
      [
        video({ key: "teaserunoff", type: "Teaser", official: false }),
        video({ key: "teaser00001", type: "Teaser" }),
      ],
      "teaser00001",
    ],
    [
      "any teaser as the last choice",
      [video({ key: "teaserunoff", type: "Teaser", official: false })],
      "teaserunoff",
    ],
  ])("takes %s", (_case, videos, expected) => {
    expect(pickTrailerKey(videos)).toBe(expected);
  });

  it.each([
    ["no videos", []],
    [
      "only clips and featurettes",
      [video({ type: "Clip" }), video({ type: "Featurette" })],
    ],
    ["only videos that are not on YouTube", [video({ site: "Vimeo" })]],
    [
      "only trailers in other languages",
      [video({ iso_639_1: "fr" }), video({ iso_639_1: null })],
    ],
  ])("returns null for %s", (_case, videos) => {
    expect(pickTrailerKey(videos)).toBeNull();
  });
});

describe("toMovieDetails with videos", () => {
  it("passes on the chosen trailer's key", () => {
    const details = toMovieDetails({
      ...HEAT,
      videos: { results: [video({ key: "znmZoVkCjpI" })] },
    });
    expect(details.trailerKey).toBe("znmZoVkCjpI");
  });
});
