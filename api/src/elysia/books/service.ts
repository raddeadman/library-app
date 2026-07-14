import { and, asc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { books, borrowed } from '../../drizzle/schema';
import { availableCopies } from '../availability';
import { db } from '../db';
import { ResourceNotFoundError } from '../errors';
import {
  buildPage,
  cursorCondition,
  decodeCursor,
  resolvePageSize,
} from '../pagination';

interface BookRow {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  copies: number;
  createdAt: Date;
}

function toBookDto(book: BookRow) {
  return { ...book, createdAt: book.createdAt.toISOString() };
}

async function findRawBookOrThrow(id: string) {
  const book = await db.query.books.findFirst({ where: eq(books.id, id) });
  if (!book) throw new ResourceNotFoundError(`Book ${id} not found`);
  return book;
}

export async function findBookOrThrow(id: string) {
  return toBookDto(await findRawBookOrThrow(id));
}

export async function findAllBooks(
  search?: string,
  pageSize?: number,
  cursor?: string,
) {
  const trimmed = search?.trim();
  const size = resolvePageSize(pageSize);
  const decoded = cursor ? decodeCursor(cursor) : undefined;
  const searchCondition = trimmed
    ? or(
        ilike(books.title, `%${trimmed}%`),
        ilike(books.author, `%${trimmed}%`),
      )
    : undefined;
  const paged = cursorCondition(books.createdAt, books.id, decoded, 'asc');
  const where =
    searchCondition && paged
      ? and(searchCondition, paged)
      : (searchCondition ?? paged);
  const rows = await db
    .select()
    .from(books)
    .where(where)
    .orderBy(asc(books.createdAt), asc(books.id))
    .limit(size + 1);
  const { items, nextCursor } = buildPage(rows, size, (r) => ({
    ts: r.createdAt,
    id: r.id,
  }));
  return { items: items.map(toBookDto), nextCursor };
}

export async function findBookAvailability(isbn: string) {
  const book = await db.query.books.findFirst({ where: eq(books.isbn, isbn) });
  if (!book)
    throw new ResourceNotFoundError(`No book with ISBN ${isbn} in the catalog`);

  const [{ activeBorrows }] = await db
    .select({ activeBorrows: sql<number>`count(*)::int` })
    .from(borrowed)
    .where(and(eq(borrowed.bookUuid, book.id), isNull(borrowed.returnedAt)));

  return {
    ...toBookDto(book),
    activeBorrows,
    availableCopies: availableCopies(book.copies, activeBorrows),
  };
}

export async function createBook(dto: {
  title: string;
  author: string;
  isbn?: string;
  copies?: number;
}) {
  const [book] = await db.insert(books).values(dto).returning();
  return toBookDto(book);
}

export async function updateBook(
  id: string,
  dto: Partial<{ title: string; author: string; isbn: string; copies: number }>,
) {
  const [book] = await db
    .update(books)
    .set(dto)
    .where(eq(books.id, id))
    .returning();
  if (!book) throw new ResourceNotFoundError(`Book ${id} not found`);
  return toBookDto(book);
}

export async function deleteBook(id: string) {
  await findRawBookOrThrow(id);
  await db.delete(books).where(eq(books.id, id));
}
