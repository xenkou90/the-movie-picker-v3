# 0001. Store the movie pool as a JSON file, not in a database

- **Status:** Accepted
- **Date:** 2026-12-01

## Context

The app picks random movies from a curated pool of about 10,000 films from TMDB. For the app, the pool is read-only: a sync script rebuilds it about once a week, and requests only read it (send it whole, pick one at random, look one up by ID). There are no user accounts and no data written by users.

v2 used PostgreSQL with Prisma for a similar pool. The database server, ORM, migrations and generated client added setup and CI complexity without doing any work a file could not do.

## Decision

A sync script writes the pool to `data/pool.json`. The server loads it into memory, validates it with Zod and reloads it when the file changes. The file is not committed: it is TMDB data and is refreshed weekly.

## Consequences

- No database server, ORM or migrations in development, CI or production.
- `npm run build` needs neither a database nor a TMDB key, because the pool is read at request time.
- The whole pool lives in server memory (a few MB), which is fine at this size.
- If the app ever needs user-written data or real queries, SQLite is the next step. Core logic does not change, because it only works with plain arrays.

## Alternatives considered

- **PostgreSQL (v2):** powerful, but solves problems this app does not have.
- **SQLite:** lighter, but still adds a driver and a schema for data that is always read whole.
- **Committing the pool to the repository:** simplest, but republishes TMDB data in a public repository and goes stale.
