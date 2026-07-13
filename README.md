# rbac-app

Bun + Elysia + Drizzle RBAC demo: JWT auth, roles (ADMIN / LIBRARIAN / USER), book lending.

## Schema

- `Role` / `UserRole` — role catalog + user↔role join table (many-to-many join, RBAC-style)
- `User` — profile
- `Credential` — username + bcrypt password hash, 1:1 with `User`
- `Book` — `id` (UUID), `title`, `author`, `isbn`, `copies`
- `Borrowed` — `bookUuid`, `userId`, `dateBorrowed`, `borrowPeriod` (days), `returnedAt`

## Setup

### Backend

```bash
# Bun must be on $PATH: export PATH="$HOME/.bun/bin:$PATH"
bun install
cp .env.example .env
# start a Postgres instance and point DATABASE_URL in .env at it (or: docker compose up -d)
npm run db:migrate
npm run db:seed
npm run start:dev
```

Runs on `http://localhost:3211` (`PORT` in `.env`). Swagger docs at `/docs` (dev only).

Env vars (`.env`, see `.env.example`): `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, `CORS_ORIGIN` (must include the frontend's origin — defaults to `http://localhost:5173`), `NODE_ENV`.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Runs on `http://localhost:5173`. Env var (`frontend/.env`, see `frontend/.env.example`): `VITE_API_BASE_URL` — must point at the running backend (default `http://localhost:3211`).

### Running both together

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
