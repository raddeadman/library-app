import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { books, borrowed, RoleName, users } from '../../drizzle/schema';
import { hasAvailableCopies } from '../availability';
import { db } from '../db';
import {
  BadRequestError,
  ForbiddenError,
  ResourceNotFoundError,
} from '../errors';
import {
  buildPage,
  cursorCondition,
  decodeCursor,
  resolvePageSize,
} from '../pagination';

export interface BorrowedRow {
  id: string;
  bookUuid: string;
  userId: string;
  dateBorrowed: Date;
  borrowPeriod: number;
  returnedAt: Date | null;
  book: {
    id: string;
    title: string;
    author: string;
    isbn: string | null;
    copies: number;
    createdAt: Date;
  };
  user?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
}

export function toBorrowedRecordDto(record: BorrowedRow) {
  return {
    id: record.id,
    bookUuid: record.bookUuid,
    userId: record.userId,
    dateBorrowed: record.dateBorrowed.toISOString(),
    borrowPeriod: record.borrowPeriod,
    returnedAt: record.returnedAt ? record.returnedAt.toISOString() : null,
    book: { ...record.book, createdAt: record.book.createdAt.toISOString() },
    user: record.user
      ? {
          ...record.user,
          createdAt: record.user.createdAt.toISOString(),
          updatedAt: record.user.updatedAt.toISOString(),
        }
      : undefined,
  };
}

async function fetchBorrowedWithBookAndUser(id: string) {
  return db.query.borrowed.findFirst({
    where: eq(borrowed.id, id),
    with: { book: true, user: true },
  });
}

export async function findAllBorrowed(pageSize?: number, cursor?: string) {
  const size = resolvePageSize(pageSize);
  const decoded = cursor ? decodeCursor(cursor) : undefined;
  const rows = await db.query.borrowed.findMany({
    where: cursorCondition(borrowed.dateBorrowed, borrowed.id, decoded, 'desc'),
    with: { book: true, user: true },
    orderBy: [desc(borrowed.dateBorrowed), desc(borrowed.id)],
    limit: size + 1,
  });
  const { items, nextCursor } = buildPage(rows, size, (r) => ({
    ts: r.dateBorrowed,
    id: r.id,
  }));
  return { items: items.map(toBorrowedRecordDto), nextCursor };
}

export async function findMyBorrowed(
  userId: string,
  pageSize?: number,
  cursor?: string,
) {
  const size = resolvePageSize(pageSize);
  const decoded = cursor ? decodeCursor(cursor) : undefined;
  const paged = cursorCondition(
    borrowed.dateBorrowed,
    borrowed.id,
    decoded,
    'desc',
  );
  const rows = await db.query.borrowed.findMany({
    where: paged
      ? and(eq(borrowed.userId, userId), paged)
      : eq(borrowed.userId, userId),
    with: { book: true },
    orderBy: [desc(borrowed.dateBorrowed), desc(borrowed.id)],
    limit: size + 1,
  });
  const { items, nextCursor } = buildPage(rows, size, (r) => ({
    ts: r.dateBorrowed,
    id: r.id,
  }));
  return { items: items.map(toBorrowedRecordDto), nextCursor };
}

export async function lendBook(dto: {
  bookId: string;
  userId: string;
  borrowPeriod: number;
}) {
  return db.transaction(async (tx) => {
    // Both queries run inside the transaction (not one on the outer pool) so a
    // single-connection engine like pglite doesn't deadlock against itself.
    // The lock is what closes the lend race: a second concurrent lend blocks
    // on `for('update')` until this transaction commits, then re-reads a fresh count.
    const [user, bookRows] = await Promise.all([
      tx.query.users.findFirst({ where: eq(users.id, dto.userId) }),
      tx.select().from(books).where(eq(books.id, dto.bookId)).for('update'),
    ]);
    const book = bookRows[0];
    if (!book) throw new ResourceNotFoundError(`Book ${dto.bookId} not found`);
    if (!user) throw new ResourceNotFoundError(`User ${dto.userId} not found`);

    const [{ activeBorrows }] = await tx
      .select({ activeBorrows: sql<number>`count(*)::int` })
      .from(borrowed)
      .where(
        and(eq(borrowed.bookUuid, dto.bookId), isNull(borrowed.returnedAt)),
      );
    if (!hasAvailableCopies(book.copies, activeBorrows)) {
      throw new BadRequestError(`No copies of "${book.title}" available`);
    }

    const [created] = await tx
      .insert(borrowed)
      .values({
        bookUuid: dto.bookId,
        userId: dto.userId,
        borrowPeriod: dto.borrowPeriod,
      })
      .returning();

    return toBorrowedRecordDto({ ...created, book, user });
  });
}

export async function returnBorrowedBook(
  id: string,
  currentUser: { id: string; roles: RoleName[] },
) {
  const record = await db.query.borrowed.findFirst({
    where: eq(borrowed.id, id),
  });
  if (!record) throw new ResourceNotFoundError(`Borrow record ${id} not found`);
  if (record.returnedAt) throw new BadRequestError('Book already returned');

  const isOwner = record.userId === currentUser.id;
  const isStaff = currentUser.roles.some(
    (r) => r === RoleName.ADMIN || r === RoleName.LIBRARIAN,
  );
  if (!isOwner && !isStaff) {
    throw new ForbiddenError('You can only return your own borrowed books');
  }

  await db
    .update(borrowed)
    .set({ returnedAt: new Date() })
    .where(eq(borrowed.id, id));

  const updated = await fetchBorrowedWithBookAndUser(id);
  return toBorrowedRecordDto(updated!);
}
