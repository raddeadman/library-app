# rbac-app

NestJS + Prisma RBAC demo: JWT auth, roles (ADMIN / LIBRARIAN / USER), book lending.

## Schema

- `Role` / `UserRole` — role catalog + user↔role join table (many-to-many join, RBAC-style)
- `User` — profile
- `Credential` — username + bcrypt password hash, 1:1 with `User`
- `Book` — `id` (UUID), `title`, `author`, `isbn`, `copies`
- `Borrowed` — `bookUuid`, `userId`, `dateBorrowed`, `borrowPeriod` (days), `returnedAt`

## Setup

```bash
npm install
# start a Postgres instance and point DATABASE_URL in .env at it
npx prisma migrate dev
npm run prisma:seed
npm run start:dev
```

Seeded users (username / password):

- `admin` / `admin123` — ADMIN
- `librarian` / `librarian123` — LIBRARIAN
- `user` / `user123` — USER

## API

- `POST /auth/login` — `{ username, password }` → `{ accessToken, user }`
- `GET /users` — ADMIN only
- `PATCH /users/:id/role` — ADMIN only, `{ role: "ADMIN"|"LIBRARIAN"|"USER" }`
- `GET /books`, `GET /books/:id` — any authenticated user
- `POST /books`, `PATCH /books/:id`, `DELETE /books/:id` — ADMIN/LIBRARIAN
- `POST /borrowed/lend` — ADMIN/LIBRARIAN, `{ bookId, userId, borrowPeriod }`
- `GET /borrowed` — ADMIN/LIBRARIAN (all records)
- `GET /borrowed/me` — current user's borrow history
- `PATCH /borrowed/:id/return` — owner of the borrow record, or ADMIN/LIBRARIAN
