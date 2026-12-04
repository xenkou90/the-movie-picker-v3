export type CsvFormat = "letterboxd" | "imdb" | "custom";

/** Where the useful columns are in a watched-list CSV (0-based indexes). */
export interface ColumnLayout {
  format: CsvFormat;
  hasHeader: boolean;
  title: number;
  year: number | null;
  imdbId: number | null;
}

// Earlier names win: IMDb has both "Title" and "Original Title".
const TITLE_HEADERS = ["title", "name", "film", "movie"];
const YEAR_HEADERS = ["year", "release year"];
const IMDB_ID_HEADERS = ["const", "imdb id", "imdb_id", "imdbid", "tconst"];

/**
 * Works out which columns of a CSV hold the title, the year and the IMDb ID,
 * by looking at its first row. Returns null when no title column can be found.
 */
export function detectColumns(
  firstRow: readonly string[],
): ColumnLayout | null {
  const headers = firstRow.map(cleanHeader);
  const title = findColumn(headers, TITLE_HEADERS);

  if (title !== null) {
    return {
      format: detectFormat(headers),
      hasHeader: true,
      title,
      year: findColumn(headers, YEAR_HEADERS),
      imdbId: findColumn(headers, IMDB_ID_HEADERS),
    };
  }

  if (looksLikeTitleAndYear(firstRow)) {
    return {
      format: "custom",
      hasHeader: false,
      title: 0,
      year: 1,
      imdbId: null,
    };
  }

  return null;
}

function cleanHeader(cell: string): string {
  return cell
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase();
}

function findColumn(
  headers: readonly string[],
  candidates: readonly string[],
): number | null {
  for (const candidate of candidates) {
    const index = headers.indexOf(candidate);
    if (index !== -1) {
      return index;
    }
  }
  return null;
}

function detectFormat(headers: readonly string[]): CsvFormat {
  if (headers.includes("letterboxd uri")) {
    return "letterboxd";
  }
  if (headers.includes("const")) {
    return "imdb";
  }
  return "custom";
}

/** True for a header-less row like ["Heat", "1995"]. */
function looksLikeTitleAndYear(row: readonly string[]): boolean {
  if (row.length !== 2) {
    return false;
  }
  const [title, year] = row;
  if (title === undefined || year === undefined) {
    return false;
  }
  return title.trim() !== "" && /^\d{4}$/.test(year.trim());
}
