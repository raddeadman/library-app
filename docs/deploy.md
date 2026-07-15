# Deploy notes

Answers the pre-deploy checklist for this app specifically, not generic advice.

## Secrets

`JWT_SECRET` has no default in `docker-compose.yml` — compose fails fast (`set JWT_SECRET in .env`) if unset. Supply it via a root `.env` file (gitignored, never commit) or the deploy platform's secret store. Same for the Postgres password if you change it from the compose default — don't hardcode real secrets into `docker-compose.yml`.

## CORS

Set `CORS_ORIGIN` to the real frontend origin(s) in prod, comma-separated if multiple. Defaults to `http://localhost:5173` for local compose use.

## Port publishing

Postgres's `5435:5432` mapping is for local dev tooling (`psql`, GUI clients) only — don't publish it in prod. Internal `api` → `postgres` traffic uses the compose DNS name `postgres` on container port `5432`, not the published host port.

## Migration / seed strategy

The `migrate` service runs `drizzle-kit migrate` then the seed script as a one-shot job on every `docker compose up`, and `api` waits on it (`condition: service_completed_successfully`) before starting. The seed script is idempotent (`onConflictDoNothing`/`onConflictDoUpdate`), safe to re-run.

The seed data is dev-only sample data (admin/librarian/user accounts, sample books) — for a real prod dataset, drop the `pnpm --filter=api db:seed` half of the `migrate` service's command and keep only the migration step.

## Logging

Both images log to stdout/stderr by default — Bun/Elysia via `console`, nginx via the `nginxinc/nginx-unprivileged` image's default access/error log targets. No file-based logging to configure; a container log collector (Docker's own, or the platform's) picks it up as-is.

## Healthcheck

`api`'s Dockerfile/compose healthcheck hits `GET /health/db`, which round-trips through Postgres — not just process liveness. `web`'s healthcheck hits `GET /` on nginx.

## TLS / reverse proxy

Both images serve plain HTTP (`api` on 3211, `web`'s nginx on 8080→5173). Neither terminates TLS. A real deploy needs a reverse proxy in front (Caddy, Traefik, or a managed load balancer) handling TLS termination and routing to both services.

## Image versioning

Tag built images with the git SHA or a release tag in CI, not just `:latest`, so a bad deploy can be rolled back to a known-good tag.

## Known tradeoff: devDependencies in the api image

`api/Dockerfile` installs without `--prod`, so `drizzle-kit` and other devDependencies ship in the final `api` image. This is deliberate: the `migrate` compose service reuses the same built `api` image (just overrides `command`) and needs `drizzle-kit` at runtime. Splitting into a slimmer prod-only stage plus a separate migrate-only stage was judged not worth the added Dockerfile complexity for this app's size — revisit if image size becomes a real constraint.
