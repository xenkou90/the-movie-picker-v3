# 0002. Keep the watched list on the user's device

- **Status:** Accepted
- **Date:** 2026-12-01

## Context

Users can upload a list of movies they have already seen (a Letterboxd or IMDb export, or their own CSV) so that picks skip them. The product has no accounts, by design.

v1 stored uploaded lists in a single shared SQLite table on the server. Every visitor's upload was merged into the same list, and "Reset" cleared it for everyone.

## Decision

The CSV is read in the browser. The parsed entries are stored in the browser's `localStorage` and validated whenever they are read. When a watched list exists, the browser downloads the movie pool (cached by the browser), filters out watched films, picks one, and then asks the server for that one movie's details. Without a watched list, the server picks.

## Consequences

- The watched list never leaves the device, not even inside a request. No personal data is stored on the server.
- A user with two devices uploads the list on each one, and clearing browser data removes it.
- Only users with a watched list download the pool (estimated around 200 KB compressed, to be measured).
- CSV reading, matching and picking live in `src/core` as plain TypeScript, so a future phone app can reuse them.
- We store the parsed entries, not the matched movie IDs, because the pool changes weekly. Re-matching takes milliseconds.

## Alternatives considered

- **Storing lists on the server per user:** needs accounts or anonymous IDs, which conflicts with "no accounts".
- **Sending watched IDs with every pick request:** works, but sends personal data with each pick, and the request grows with the list (3,000+ IDs for heavy users).
