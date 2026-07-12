import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { books, borrowed, RoleName, users } from '../../drizzle/schema';
import { db } from '../db';
import {
  BadRequestError,
  ForbiddenError,
  ResourceNotFoundError,
} from '../errors';

interface BorrowedRow {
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

function toBorrowedRecordDto(record: BorrowedRow) {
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

export async function findAllBorrowed() {
  const rows = await db.query.borrowed.findMany({
    with: { book: true, user: true },
    orderBy: [desc(borrowed.dateBorrowed)],
  });
  return rows.map(toBorrowedRecordDto);
}

export async function findMyBorrowed(userId: string) {
  const rows = await db.query.borrowed.findMany({
    where: eq(borrowed.userId, userId),
    with: { book: true },
    orderBy: [desc(borrowed.dateBorrowed)],
  });
  return rows.map(toBorrowedRecordDto);
}

export async function lendBook(dto: {
  bookId: string;
  userId: string;
  borrowPeriod: number;
}) {
  const book = await db.query.books.findFirst({
    where: eq(books.id, dto.bookId),
  });
  if (!book) throw new ResourceNotFoundError(`Book ${dto.bookId} not found`);

  const user = await db.query.users.findFirst({
    where: eq(users.id, dto.userId),
  });
  if (!user) throw new ResourceNotFoundError(`User ${dto.userId} not found`);

  const [{ activeBorrows }] = await db
    .select({ activeBorrows: sql<number>`count(*)::int` })
    .from(borrowed)
    .where(and(eq(borrowed.bookUuid, dto.bookId), isNull(borrowed.returnedAt)));
  if (activeBorrows >= book.copies) {
    throw new BadRequestError(`No copies of "${book.title}" available`);
  }

  const [created] = await db
    .insert(borrowed)
    .values({
      bookUuid: dto.bookId,
      userId: dto.userId,
      borrowPeriod: dto.borrowPeriod,
    })
    .returning();

  const record = await fetchBorrowedWithBookAndUser(created.id);
  return toBorrowedRecordDto(record!);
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
