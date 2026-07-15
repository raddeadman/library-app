# --- deps ---
# pnpm's CLI doesn't run under Bun (it hits `node:sqlite`, which Bun 1.3 doesn't
# implement) -- install under Node, then copy the resulting node_modules into
# the Bun runtime stage. Bun only ever executes app code, never pnpm itself.
FROM node:22.22.1-alpine AS deps

WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY api/package.json ./api/
COPY web/package.json ./web/

RUN corepack enable && \
    corepack prepare pnpm@11.10.0 --activate && \
    pnpm install --filter=api --frozen-lockfile

# --- runtime ---
FROM oven/bun:1.3.14-alpine

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/api/node_modules ./api/node_modules
COPY api ./api

USER bun
ENV NODE_ENV=production
WORKDIR /app/api

EXPOSE 3211

HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3211/health/db || exit 1

CMD ["bun", "run", "src/elysia/index.ts"]
