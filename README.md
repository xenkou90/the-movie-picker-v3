# The Movie Picker — Random Movie Recommender

[![CI](https://github.com/xenkou90/the-movie-picker-v3/actions/workflows/ci.yml/badge.svg)](https://github.com/xenkou90/the-movie-picker-v3/actions/workflows/ci.yml)

**Live:** https://whatshouldiwatch.site

A mobile-first web app that picks a random movie for you from a curated pool of about 15,000 films. Upload your watched list (a Letterboxd or IMDb export, or a simple CSV) and it only suggests movies you haven't seen. There are no accounts: your list stays on your device. It's a ground-up rebuild of the original app, moving from Python, Flask, SQLite and vanilla HTML, CSS and JavaScript to **Next.js, React, TypeScript and Tailwind CSS**.

> **Status:** in development. The original version's source remains at [the-movie-picker](https://github.com/xenkou90/the-movie-picker).

## Why rebuild it

The original app worked, but it had problems that couldn't be fixed without a new design:

- Uploaded watched lists were stored in one shared table on the server. Every visitor's upload was merged into the same list, and "Reset" cleared it for everyone.
- Matching compared exact titles only. It ignored the release year, so a remake hid the original, and differences in capitalization or accents broke matches.
- Only CSV files with a `Name` column could be read, so IMDb exports failed.
- The movie pool held fewer than 200 films and was reshuffled every six hours, which is far too small for someone who has seen thousands of movies.
- The CSV upload was hidden on mobile, even though most people decide what to watch on their phone.
- The TMDB API key was committed to the repository (it has since been rotated).

The goal is the same idea and visual identity, rebuilt mobile-first, with typed and tested logic and the user's data kept on their own device.

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router)
- React 19 and TypeScript (strict mode, with checked index access)
- Tailwind CSS 4
- [Vitest](https://vitest.dev) unit tests
- [Zod](https://zod.dev) to validate data at the boundaries (environment, TMDB responses, files)
- ESLint (including a rule that keeps the shared logic free of framework code) and Prettier
- GitHub Actions CI
- Movie data from [TMDB](https://www.themoviedb.org)

## Architecture

- `src/app` holds the Next.js pages, layouts and API routes.
- `src/core` holds plain TypeScript logic shared by the browser, the server and a future phone app. It may not import React, Next.js, Node.js built-ins or app code; ESLint enforces this.
- `src/server` holds server-only code: the environment, the TMDB client and the movie pool.
- `src/client` holds browser-side code: talking to our own API, remembering the last pick and copying to the clipboard.
- `src/components` holds the React components: the header and menu, the movie card and the picker.
- `scripts` holds command-line tools: the TMDB sync and a watched-list check. They reuse the same code as the app.
- Key decisions are recorded as short Architecture Decision Records:
  - [0001. Store the movie pool as a JSON file, not in a database](docs/decisions/0001-json-movie-pool.md)
  - [0002. Keep the watched list on the user's device](docs/decisions/0002-watched-list-on-device.md)

## API

The web app and a future phone app use the same HTTP API. Errors return a code, like `{ "error": "not-in-pool" }`, and the client decides how to word it.

| Endpoint                 | Returns                                                    |
| ------------------------ | ---------------------------------------------------------- |
| `GET /api/health`        | Status and pool size (`503` when there is no pool)         |
| `GET /api/v1/pick`       | A random movie with full details (never cached)            |
| `GET /api/v1/movies/:id` | Details for one movie in the pool (`404` for other films)  |
| `GET /api/v1/pool`       | The whole pool, for picking on the device (with an `ETag`) |

## Getting started

Requires [Node.js](https://nodejs.org) 26 (LTS). With [nvm](https://github.com/nvm-sh/nvm), `nvm use` picks up the version from `.nvmrc`.

```bash
nvm use
npm ci
cp .env.example .env.local
npm run dev
```

Then open http://localhost:3000. The movie data needs a TMDB API Read Access Token in `.env.local` (themoviedb.org → Settings → API); the pages and the tests run without it.

| Command                               | What it does                                                           |
| ------------------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`                         | Start the development server                                           |
| `npm run dev:phone`                   | Start the development server for a phone on USB (see below)            |
| `npm run format`                      | Format all files with Prettier                                         |
| `npm run format:check`                | Check formatting without changing files                                |
| `npm run lint`                        | Check the code with ESLint                                             |
| `npm run typecheck`                   | Generate route types and check types with TypeScript                   |
| `npm test`                            | Run the unit tests once                                                |
| `npm run test:watch`                  | Run the unit tests on every save                                       |
| `npm run sync`                        | Build the movie pool from TMDB into `data/pool.json` (needs the token) |
| `npm run check-watched -- <file.csv>` | Show how a watched-list CSV matches the pool                           |
| `npm run build`                       | Create a production build                                              |

## Running with Docker

The app and the TMDB sync each have their own image, built from one `Dockerfile` and run with Docker Compose. Both read the token from `.env.local`.

```bash
docker compose --profile tools build   # build the app and sync images
docker compose up -d                   # start the app on http://localhost:3000
docker compose run --rm sync           # refresh data/pool.json from TMDB
docker compose logs -f app             # follow the app's logs
docker compose down                    # stop the app
```

The app is published on `127.0.0.1:3000` by default. To use another host port (for example when 3000 is already taken), set `APP_PORT` in a `.env` file next to `compose.yaml`:

```bash
echo "APP_PORT=3002" >> .env
```

`.env` is read by `docker compose` itself to fill in `compose.yaml`; the app's secrets stay in `.env.local`.

The app reads `data/pool.json` read-only and picks up a new pool without a restart.

To check the production version on your machine, run it with Docker (`docker compose up -d --build`): it's the same image and the same standalone server as in production. There is no `npm start`, because the app is built as a standalone server, which `next start` doesn't support.

## Testing on an Android phone

With a USB cable, Chrome on an Android phone opens the app as `localhost`, so features that need a secure page (such as copying to the clipboard) work, and Chrome on the computer can show DevTools for the page on the phone. This uses Google's `adb` tool; Chrome's built-in USB discovery can stay stuck on "Pending authentication" on some phones.

One-time setup:

1. On the phone, turn on **Developer options** and **USB debugging**.
2. On Windows, download Google's [SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools) and extract it, for example to `C:\platform-tools`.
3. Connect the phone, run `.\adb devices` in PowerShell in the folder that contains `adb.exe`, and allow USB debugging on the phone. The phone is then listed as `device`.

Each time the cable is connected (PowerShell, same folder):

```powershell
.\adb reverse tcp:3000 tcp:3000
.\adb forward tcp:9222 localabstract:chrome_devtools_remote
```

Then start the app and open `localhost:3000` in Chrome on the phone:

```bash
npm run dev:phone              # the development server
docker compose up -d --build   # or the production version
```

`dev:phone` listens on `0.0.0.0` because under WSL 2, Windows forwards the dev server only on its IPv6 address, while `adb` connects over IPv4.

For DevTools, open `chrome://inspect/#devices` in Chrome on the computer, choose **Configure…**, add `localhost:9222`, and click **inspect** under **Remote Target**.

## Deployment

Production runs at **https://whatshouldiwatch.site** on a small Ubuntu server. Docker Compose runs the app, bound to `127.0.0.1` only, and nginx in front of it handles HTTPS (Let's Encrypt), the HTTP → HTTPS redirect and the `www` → main domain redirect.

The project folder on the server has two files that are not in Git:

| File         | Contents                                                                   |
| ------------ | -------------------------------------------------------------------------- |
| `.env.local` | `TMDB_READ_TOKEN`, with permissions `600`                                  |
| `.env`       | `APP_PORT` (the host port nginx forwards to) and `TAG` (the image version) |

Every image is tagged with the short commit ID it was built from, so you always know which code is running.

### Deploy a new version

```bash
git pull
sed -i "s/^TAG=.*/TAG=$(git rev-parse --short HEAD)/" .env
docker compose --profile tools build
docker compose up -d
docker compose ps
```

### Roll back

Older images stay on the server, so a rollback needs no rebuild: set `TAG` in `.env` back to the previous commit ID and run `docker compose up -d`.

### Clean up

Keep the running version and the one before it, so a rollback is always possible. After a successful deploy, remove the images from two versions ago and build cache older than 30 days:

```bash
docker image ls --filter 'reference=movie-picker*'
docker image rm movie-picker:OLD_TAG movie-picker-sync:OLD_TAG
docker builder prune -f --filter until=720h
docker system df
```

Docker refuses to remove an image that a running container uses, so the live version is safe.

### Pool sync

A weekly cron job (Mondays, 04:17 UTC) runs `docker compose run --rm -T sync` under `flock` and appends its output to a log file. The app picks up the new pool without a restart.

## Workflow

- `main` is protected and always deployable. All work happens on feature branches.
- Every pull request is checked by GitHub Actions: formatting, linting, type checking, unit tests and a production build. A pull request can't be merged unless all checks pass.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org).
- Pull requests are merged with rebase merging, so every individual commit stays visible in a linear history.
- Milestones are tagged, starting with `v0.1-foundation`.

## Roadmap

- [x] Project foundation: tooling, unit tests, CI, branch protection
- [x] Core logic: CSV reading, title matching, random pick
- [x] Movie data: TMDB sync and API routes
- [x] First deployment: Docker, nginx, HTTPS
- [ ] Picker: pick button, movie card, loading and error states
- [ ] Watched list: CSV upload, stored on the device
- [ ] About page, search engine basics, accessibility and performance review
- [ ] Launch on the new domain

## Credits

Imagined, created & designed by Xeno. Logo and branding © Xeno. All rights reserved.

Movie data and images from [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
