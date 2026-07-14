import * as bcrypt from 'bcrypt';
import { sql } from 'drizzle-orm';
import {
  books,
  credentials,
  RoleName,
  roles,
  userRoles,
  users,
} from '../../src/drizzle/schema';
import { db } from '../../src/elysia/db';

// Low cost factor -- these are throwaway test credentials, not production ones,
// and a real bcrypt cost factor would noticeably slow down every test that logs in.
const TEST_BCRYPT_ROUNDS = 4;

export async function resetDb() {
  await db.execute(
    sql`TRUNCATE TABLE borrowed, user_roles, credentials, users, books, roles RESTART IDENTITY CASCADE`,
  );
}

export async function seedRoles(): Promise<Record<RoleName, string>> {
  const inserted = await db
    .insert(roles)
    .values([
      { name: RoleName.ADMIN },
      { name: RoleName.LIBRARIAN },
      { name: RoleName.USER },
    ])
    .returning();
  return Object.fromEntries(inserted.map((r) => [r.name, r.id])) as Record<
    RoleName,
    string
  >;
}

let userCounter = 0;

export async function createUser(opts: {
  email?: string;
  username?: string;
  password?: string;
  name?: string;
  role: RoleName;
  roleIds: Record<RoleName, string>;
}) {
  userCounter += 1;
  const username = opts.username ?? `user${userCounter}`;
  const email = opts.email ?? `${username}@test.local`;
  const password = opts.password ?? 'password123';

  const [user] = await db
    .insert(users)
    .values({ name: opts.name ?? username, email })
    .returning();

  const passwordHash = await bcrypt.hash(password, TEST_BCRYPT_ROUNDS);
  await db
    .insert(credentials)
    .values({ userId: user.id, username, passwordHash });
  await db
    .insert(userRoles)
    .values({ userId: user.id, roleId: opts.roleIds[opts.role] });

  return { ...user, username, password };
}

let bookCounter = 0;

export async function createBook(
  opts: {
    title?: string;
    author?: string;
    isbn?: string;
    copies?: number;
  } = {},
) {
  bookCounter += 1;
  const [book] = await db
    .insert(books)
    .values({
      title: opts.title ?? `Test Book ${bookCounter}`,
      author: opts.author ?? 'Test Author',
      isbn: opts.isbn ?? `test-isbn-${bookCounter}`,
      copies: opts.copies ?? 1,
    })
    .returning();
  return book;
}
