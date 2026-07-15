# rbac-app

[![CI](https://github.com/raddeadman/library-app/actions/workflows/ci.yml/badge.svg)](https://github.com/raddeadman/library-app/actions/workflows/ci.yml)

Bun + Elysia + Drizzle RBAC demo: JWT auth, roles (ADMIN / LIBRARIAN / USER), book lending.

## Schema

- `Role` / `UserRole` — role catalog + user↔role join table (many-to-many join, RBAC-style)
- `User` — profile
- `Credential` — username + bcrypt password hash, 1:1 with `User`
- `Book` — `id` (UUID), `title`, `author`, `isbn`, `copies`
- `Borrowed` — `bookUuid`, `userId`, `dateBorrowed`, `borrowPeriod` (days), `returnedAt`

## Setup

### Docker (whole app, no Bun/pnpm on host)

```bash
cp .env.example .env   # set JWT_SECRET at minimum
docker compose up --build
```

Brings up Postgres, runs migrations + seed, then starts the API (`http://localhost:3211`) and frontend (`http://localhost:5173`). See `docs/deploy.md` for prod deployment notes.

### Pull the published images

Every merge to `main` builds and publishes both images to GHCR (see `.github/workflows/build.yml`), tagged with `latest` and the commit SHA:

```bash
docker pull ghcr.io/raddeadman/library-app-api:latest
docker pull ghcr.io/raddeadman/library-app-web:latest
```

Point `docker-compose.yml`'s `api`/`web` services at these images (instead of `build:`) to run the published build without a local checkout. The `api` image still needs `DATABASE_URL`/`JWT_SECRET` env vars and a migrated Postgres, same as running it from source.

### Without Docker

pnpm workspace: backend in `api/`, frontend in `web/`, one `pnpm install` at the root for both.

```bash
# Bun must be on $PATH: export PATH="$HOME/.bun/bin:$PATH"
pnpm install
```

#### Backend

```bash
cp api/.env.example api/.env
# start a Postgres instance and point DATABASE_URL in api/.env at it (or: docker compose up -d postgres)
pnpm -F api db:migrate
pnpm -F api db:seed
pnpm -F api start:dev
```

Runs on `http://localhost:3211` (`PORT` in `api/.env`). Swagger docs at `/docs` (dev only).

Env vars (`api/.env`, see `api/.env.example`): `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, `CORS_ORIGIN` (must include the frontend's origin — defaults to `http://localhost:5173`), `NODE_ENV`.

#### Frontend

```bash
cp web/.env.example web/.env
pnpm -F web dev
```

Runs on `http://localhost:5173`. Env var (`web/.env`, see `web/.env.example`): `VITE_API_BASE_URL` — must point at the running backend (default `http://localhost:3211`).

#### Running both together

Start the backend first, then the frontend, in two terminals — the frontend calls the backend at `VITE_API_BASE_URL` and the backend must allow the frontend's origin via `CORS_ORIGIN`. With both `.env` files left at their defaults (backend on `3211`, frontend on `5173`) this works out of the box.

Seeded users (username / password):

- `admin` / `admin123` — ADMIN
- `librarian` / `librarian123` — LIBRARIAN
- `user` / `user123` — USER

## API

- `POST /auth/login` — `{ username, password }` → sets an httpOnly `access_token` cookie, returns `{ user }`
- `POST /auth/logout` — clears the cookie
- `GET /users` — ADMIN only
- `PATCH /users/:id/role` — ADMIN only, `{ role: "ADMIN"|"LIBRARIAN"|"USER" }`
- `GET /books`, `GET /books/:id`, `GET /books/isbn/:isbn` — public
- `POST /books`, `PATCH /books/:id`, `DELETE /books/:id` — ADMIN/LIBRARIAN
- `POST /borrowed/lend` — ADMIN/LIBRARIAN, `{ bookId, userId, borrowPeriod }`
- `GET /borrowed` — ADMIN/LIBRARIAN (all records)
- `GET /borrowed/me` — current user's borrow history
- `PATCH /borrowed/:id/return` — owner of the borrow record, or ADMIN/LIBRARIAN
