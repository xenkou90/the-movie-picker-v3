import Papa from "papaparse";
import { normalizeTitle } from "../titles";
import { detectColumns, type ColumnLayout, type CsvFormat } from "./columns";

/** One movie from the user's watched list, as written in their file. */
export interface WatchedEntry {
  title: string;
  year: number | null;
  imdbId: string | null;
}

export type ParseError = "empty-file" | "no-title-column" | "no-movies";

export type ParseResult =
  | {
      ok: true;
      format: CsvFormat;
      entries: WatchedEntry[];
      skippedRows: number;
    }
  | { ok: false; error: ParseError };

/**
 * Reads a watched-list CSV (Letterboxd, IMDb or a simple Title,Year file).
 * Rows that can't be read are counted in `skippedRows`; duplicates are removed.
 */
export function parseWatchedCsv(text: string): ParseResult {
  const { data: rows } = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    skipEmptyLines: "greedy",
  });

  const [firstRow] = rows;
  if (firstRow === undefined) {
    return { ok: false, error: "empty-file" };
  }

  const layout = detectColumns(firstRow);
  if (layout === null) {
    return { ok: false, error: "no-title-column" };
  }

  const dataRows = layout.hasHeader ? rows.slice(1) : rows;
  const entries = new Map<string, WatchedEntry>();
  let skippedRows = 0;

  for (const row of dataRows) {
    const entry = readRow(row, layout);
    if (entry === null) {
      skippedRows++;
      continue;
    }
    const key = entry.imdbId ?? `${normalizeTitle(entry.title)}|${entry.year}`;
    if (!entries.has(key)) {
      entries.set(key, entry);
    }
  }

  if (entries.size === 0) {
    return { ok: false, error: "no-movies" };
  }

  return {
    ok: true,
    format: layout.format,
    entries: [...entries.values()],
    skippedRows,
  };
}

function readRow(
  row: readonly string[],
  layout: ColumnLayout,
): WatchedEntry | null {
  const title = cell(row, layout.title);
  if (normalizeTitle(title) === "") {
    return null;
  }

  const rawYear = cell(row, layout.year);
  if (rawYear !== "" && !/^\d{4}$/.test(rawYear)) {
    return null;
  }

  const rawImdbId = cell(row, layout.imdbId);

  return {
    title,
    year: rawYear === "" ? null : Number(rawYear),
    imdbId: /^tt\d+$/.test(rawImdbId) ? rawImdbId : null,
  };
}

/** The trimmed text in a column, or "" when the column or cell is missing. */
function cell(row: readonly string[], index: number | null): string {
  if (index === null) {
    return "";
  }
  return row[index]?.trim() ?? "";
}
