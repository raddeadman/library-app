import { beforeEach, describe, expect, test } from 'bun:test';
import { and, eq, isNull } from 'drizzle-orm';
import { RoleName, borrowed } from '../../src/drizzle/schema';
import { db } from '../../src/elysia/db';
import * as borrowedService from '../../src/elysia/borrowed/service';
import {
  createBook,
  createUser,
  resetDb,
  seedRoles,
} from '../helpers/factories';

let roleIds: Record<RoleName, string>;

beforeEach(async () => {
  await resetDb();
  roleIds = await seedRoles();
});

describe('lendBook', () => {
  test('lends a book when a copy is available', async () => {
    const book = await createBook({ copies: 1 });
    const user = await createUser({ role: RoleName.USER, roleIds });

    const record = await borrowedService.lendBook({
      bookId: book.id,
      userId: user.id,
      borrowPeriod: 14,
    });

    expect(record.bookUuid).toBe(book.id);
    expect(record.userId).toBe(user.id);
    expect(record.returnedAt).toBeNull();
  });

  test('rejects with 400 when no copies are available', async () => {
    const book = await createBook({ copies: 1 });
    const first = await createUser({ role: RoleName.USER, roleIds });
    const second = await createUser({ role: RoleName.USER, roleIds });

    await borrowedService.lendBook({
      bookId: book.id,
      userId: first.id,
      borrowPeriod: 14,
    });

    // bun-types mis-types expect(...).rejects as synchronous; the await is required at runtime.
    // eslint-disable-next-line @typescript-eslint/await-thenable
    await expect(
      borrowedService.lendBook({
        bookId: book.id,
        userId: second.id,
        borrowPeriod: 14,
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test('rejects with 404 for a missing book', async () => {
    const user = await createUser({ role: RoleName.USER, roleIds });

    // eslint-disable-next-line @typescript-eslint/await-thenable
    await expect(
      borrowedService.lendBook({
        bookId: crypto.randomUUID(),
        userId: user.id,
        borrowPeriod: 14,
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  test('rejects with 404 for a missing user', async () => {
    const book = await createBook({ copies: 1 });

    // eslint-disable-next-line @typescript-eslint/await-thenable
    await expect(
      borrowedService.lendBook({
        bookId: book.id,
        userId: crypto.randomUUID(),
        borrowPeriod: 14,
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  test('never lends more copies than exist under concurrent lends of the last copy', async () => {
    const book = await createBook({ copies: 1 });
    const borrowers = await Promise.all(
      Array.from({ length: 5 }, () =>
        createUser({ role: RoleName.USER, roleIds }),
      ),
    );

    const results = await Promise.allSettled(
      borrowers.map((u) =>
        borrowedService.lendBook({
          bookId: book.id,
          userId: u.id,
          borrowPeriod: 14,
        }),
      ),
    );

    const succeeded = results.filter((r) => r.status === 'fulfilled');
    expect(succeeded).toHaveLength(1);

    const activeRows = await db
      .select()
      .from(borrowed)
      .where(and(eq(borrowed.bookUuid, book.id), isNull(borrowed.returnedAt)));
    expect(activeRows).toHaveLength(1);
  });
});

describe('returnBorrowedBook', () => {
  test('the owner can return their own book', async () => {
    const book = await createBook({ copies: 1 });
    const user = await createUser({ role: RoleName.USER, roleIds });
    const record = await borrowedService.lendBook({
      bookId: book.id,
      userId: user.id,
      borrowPeriod: 14,
    });

    const returned = await borrowedService.returnBorrowedBook(record.id, {
      id: user.id,
      roles: [RoleName.USER],
    });

    expect(returned.returnedAt).not.toBeNull();
  });

  test('a non-owner, non-staff user gets 403', async () => {
    const book = await createBook({ copies: 1 });
    const owner = await createUser({ role: RoleName.USER, roleIds });
    const stranger = await createUser({ role: RoleName.USER, roleIds });
    const record = await borrowedService.lendBook({
      bookId: book.id,
      userId: owner.id,
      borrowPeriod: 14,
    });

    // eslint-disable-next-line @typescript-eslint/await-thenable
    await expect(
      borrowedService.returnBorrowedBook(record.id, {
        id: stranger.id,
        roles: [RoleName.USER],
      }),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  test("staff (LIBRARIAN) can return someone else's book", async () => {
    const book = await createBook({ copies: 1 });
    const owner = await createUser({ role: RoleName.USER, roleIds });
    const librarian = await createUser({ role: RoleName.LIBRARIAN, roleIds });
    const record = await borrowedService.lendBook({
      bookId: book.id,
      userId: owner.id,
      borrowPeriod: 14,
    });

    const returned = await borrowedService.returnBorrowedBook(record.id, {
      id: librarian.id,
      roles: [RoleName.LIBRARIAN],
    });

    expect(returned.returnedAt).not.toBeNull();
  });

  test('returning an already-returned record throws 400', async () => {
    const book = await createBook({ copies: 1 });
    const user = await createUser({ role: RoleName.USER, roleIds });
    const record = await borrowedService.lendBook({
      bookId: book.id,
      userId: user.id,
      borrowPeriod: 14,
    });
    await borrowedService.returnBorrowedBook(record.id, {
      id: user.id,
      roles: [RoleName.USER],
    });

    // eslint-disable-next-line @typescript-eslint/await-thenable
    await expect(
      borrowedService.returnBorrowedBook(record.id, {
        id: user.id,
        roles: [RoleName.USER],
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
