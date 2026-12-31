/** The one part of the browser's Clipboard that we use. */
type TextClipboard = Pick<Clipboard, "writeText">;

/**
 * Copies text to the clipboard and reports whether it worked. Never throws:
 * the browser may refuse, or have no clipboard at all (on http pages).
 */
export async function copyText(
  text: string,
  clipboard?: TextClipboard,
): Promise<boolean> {
  try {
    await (clipboard ?? navigator.clipboard).writeText(text);
    return true;
  } catch {
    return false;
  }
}
