import { and, asc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { books, borrowed } from '../../drizzle/schema';
import { db } from '../db';
import { ResourceNotFoundError } from '../errors';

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

export async function findAllBooks(search?: string) {
  const trimmed = search?.trim();
  const rows = await db
    .select()
    .from(books)
    .where(
      trimmed
        ? or(
            ilike(books.title, `%${trimmed}%`),
            ilike(books.author, `%${trimmed}%`),
          )
        : undefined,
    )
    .orderBy(asc(books.createdAt));
  return rows.map(toBookDto);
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
    availableCopies: book.copies - activeBorrows,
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
