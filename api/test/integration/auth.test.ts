import { beforeEach, describe, expect, test } from 'bun:test';
import { RoleName } from '../../src/drizzle/schema';
import { app } from '../../src/elysia/app';
import {
  createBook,
  createUser,
  resetDb,
  seedRoles,
} from '../helpers/factories';
import { jsonRequest, loginAs, readJson } from '../helpers/http';

let roleIds: Record<RoleName, string>;

beforeEach(async () => {
  await resetDb();
  roleIds = await seedRoles();
});

describe('cookie auth', () => {
  test('login sets a cookie and /auth/me reads it back', async () => {
    const user = await createUser({
      username: 'reader',
      password: 'password123',
      role: RoleName.USER,
      roleIds,
    });

    const { cookie } = await loginAs(app, 'reader', 'password123');
    const res = await app.handle(jsonRequest('/auth/me', { cookie }));

    expect(res.status).toBe(200);
    const body = await readJson<{ id: string; roles: RoleName[] }>(res);
    expect(body.id).toBe(user.id);
    expect(body.roles).toEqual([RoleName.USER]);
  });

  test('/auth/me is 401 without a cookie', async () => {
    const res = await app.handle(jsonRequest('/auth/me'));
    expect(res.status).toBe(401);
  });

  test('login with a wrong password is 401', async () => {
    await createUser({
      username: 'reader',
      password: 'password123',
      role: RoleName.USER,
      roleIds,
    });

    const res = await app.handle(
      jsonRequest('/auth/login', {
        method: 'POST',
        body: { username: 'reader', password: 'wrong-password' },
      }),
    );
    expect(res.status).toBe(401);
  });
});

describe('lend RBAC', () => {
  test('a USER cannot lend books (403)', async () => {
    const book = await createBook({ copies: 1 });
    const patron = await createUser({ role: RoleName.USER, roleIds });
    const { cookie } = await loginAs(app, patron.username, patron.password);

    const res = await app.handle(
      jsonRequest('/borrowed/lend', {
        method: 'POST',
        cookie,
        body: { bookId: book.id, userId: patron.id, borrowPeriod: 14 },
      }),
    );

    expect(res.status).toBe(403);
  });

  test('a LIBRARIAN can lend books', async () => {
    const book = await createBook({ copies: 1 });
    const librarian = await createUser({ role: RoleName.LIBRARIAN, roleIds });
    const patron = await createUser({ role: RoleName.USER, roleIds });
    const { cookie } = await loginAs(
      app,
      librarian.username,
      librarian.password,
    );

    const res = await app.handle(
      jsonRequest('/borrowed/lend', {
        method: 'POST',
        cookie,
        body: { bookId: book.id, userId: patron.id, borrowPeriod: 14 },
      }),
    );

    expect(res.status).toBe(200);
  });

  test('lending without a session is 401, not 403', async () => {
    const book = await createBook({ copies: 1 });
    const patron = await createUser({ role: RoleName.USER, roleIds });

    const res = await app.handle(
      jsonRequest('/borrowed/lend', {
        method: 'POST',
        body: { bookId: book.id, userId: patron.id, borrowPeriod: 14 },
      }),
    );

    expect(res.status).toBe(401);
  });
});
