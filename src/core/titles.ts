/**
 * Turns a movie title into a key for comparing titles from different sources.
 * For example, "Amélie" and "AMELIE", or "Ocean's Eleven" and "Oceans Eleven",
 * get the same key. The key is for comparing only, never for display.
 */
export function normalizeTitle(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['‘’`]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
