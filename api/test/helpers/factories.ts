import { sql } from 'drizzle-orm';
import { RoleName, roles } from '../../src/drizzle/schema';
import * as booksService from '../../src/elysia/books/service';
import { db } from '../../src/elysia/db';
import * as usersService from '../../src/elysia/users/service';

export async function resetDb() {
  await db.execute(
    sql`TRUNCATE TABLE borrowed, user_roles, credentials, users, books, roles RESTART IDENTITY CASCADE`,
  );
}

export async function seedRoles() {
  await db
    .insert(roles)
    .values([
      { name: RoleName.ADMIN },
      { name: RoleName.LIBRARIAN },
      { name: RoleName.USER },
    ]);
}

export async function createUser(opts: {
  email?: string;
  username?: string;
  password?: string;
  name?: string;
  role: RoleName;
}) {
  const id = crypto.randomUUID().slice(0, 8);
  const username = opts.username ?? `user-${id}`;
  const email = opts.email ?? `${username}@test.local`;
  const password = opts.password ?? 'password123';

  const user = await usersService.createUser({
    name: opts.name ?? username,
    email,
    username,
    password,
    role: opts.role,
  });

  return { ...user, username, password };
}

export async function createBook(
  opts: {
    title?: string;
    author?: string;
    isbn?: string;
    copies?: number;
  } = {},
) {
  const id = crypto.randomUUID().slice(0, 8);
  return booksService.createBook({
    title: opts.title ?? `Test Book ${id}`,
    author: opts.author ?? 'Test Author',
    isbn: opts.isbn ?? `test-isbn-${id}`,
    copies: opts.copies ?? 1,
  });
}
