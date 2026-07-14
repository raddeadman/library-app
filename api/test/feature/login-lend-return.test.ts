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

interface AvailabilityDto {
  availableCopies: number;
}

interface BorrowedRecordDto {
  id: string;
  returnedAt: string | null;
}

let roleIds: Record<RoleName, string>;

beforeEach(async () => {
  await resetDb();
  roleIds = await seedRoles();
});

describe('login -> lend -> return', () => {
  test('a librarian lends a book to a patron, who then returns it, restoring availability', async () => {
    const book = await createBook({ copies: 1, isbn: 'feature-flow-isbn' });
    const librarian = await createUser({ role: RoleName.LIBRARIAN, roleIds });
    const patron = await createUser({ role: RoleName.USER, roleIds });

    const { cookie: librarianCookie } = await loginAs(
      app,
      librarian.username,
      librarian.password,
    );

    const availableBefore = await app.handle(
      jsonRequest(`/books/isbn/${book.isbn}`),
    );
    expect(
      (await readJson<AvailabilityDto>(availableBefore)).availableCopies,
    ).toBe(1);

    const lendRes = await app.handle(
      jsonRequest('/borrowed/lend', {
        method: 'POST',
        cookie: librarianCookie,
        body: { bookId: book.id, userId: patron.id, borrowPeriod: 14 },
      }),
    );
    expect(lendRes.status).toBe(200);
    const borrowedRecord = await readJson<BorrowedRecordDto>(lendRes);
    expect(borrowedRecord.returnedAt).toBeNull();

    const availableAfterLend = await app.handle(
      jsonRequest(`/books/isbn/${book.isbn}`),
    );
    expect(
      (await readJson<AvailabilityDto>(availableAfterLend)).availableCopies,
    ).toBe(0);

    const { cookie: patronCookie } = await loginAs(
      app,
      patron.username,
      patron.password,
    );

    const returnRes = await app.handle(
      jsonRequest(`/borrowed/${borrowedRecord.id}/return`, {
        method: 'PATCH',
        cookie: patronCookie,
      }),
    );
    expect(returnRes.status).toBe(200);
    const returnedRecord = await readJson<BorrowedRecordDto>(returnRes);
    expect(returnedRecord.returnedAt).not.toBeNull();

    const availableAfterReturn = await app.handle(
      jsonRequest(`/books/isbn/${book.isbn}`),
    );
    expect(
      (await readJson<AvailabilityDto>(availableAfterReturn)).availableCopies,
    ).toBe(1);
  });
});
