# ---- Base: Node.js 26 (as in .nvmrc) on a small Debian ----
FROM node:26-trixie-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# ---- Dependencies: re-installed only when the package files change ----
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# ---- Build: compile the app ----
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build && mkdir -p public

# ---- Sync: the TMDB sync script, run as a one-off container ----
FROM base AS sync
ENV NPM_CONFIG_UPDATE_NOTIFIER=false
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json tsconfig.json ./
COPY --chown=node:node scripts ./scripts
COPY --chown=node:node src ./src
USER node
CMD ["npm", "run", "sync"]

# ---- Runner: only what the server needs, as a normal user ----
# Last on purpose: a plain `docker build` builds the last stage.
FROM base AS runner
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
