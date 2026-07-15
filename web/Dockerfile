# --- build ---
FROM node:22.22.1-alpine AS build

WORKDIR /app

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY api/package.json ./api/
COPY web/package.json ./web/

RUN corepack enable && \
    corepack prepare pnpm@11.10.0 --activate && \
    pnpm install --filter=web --frozen-lockfile

COPY api/docs/openapi.json ./api/docs/openapi.json
COPY web ./web

ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN pnpm --filter=web build

# --- runtime ---
FROM nginxinc/nginx-unprivileged:1.29-alpine

COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/web/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1:8080/ || exit 1
