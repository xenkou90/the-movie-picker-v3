import { describe, expect, it } from "vitest";
import type { MovieDetails } from "@/core/movie";
import { toMovieDetails } from "./movie-details";
import type { TmdbMovieDetails } from "./schemas";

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
