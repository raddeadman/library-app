import { and, asc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { books, borrowed } from '../../drizzle/schema';
import { db } from '../db';
import { ResourceNotFoundError } from '../errors';

export async function findBookOrThrow(id: string) {
  const book = await db.query.books.findFirst({ where: eq(books.id, id) });
  if (!book) throw new ResourceNotFoundError(`Book ${id} not found`);
  return book;
}

export function findAllBooks(search?: string) {
  const trimmed = search?.trim();
  return db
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
    ...book,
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
  return book;
}

export async function updateBook(
  id: string,
  dto: Partial<{ title: string; author: string; isbn: string; copies: number }>,
) {
  await findBookOrThrow(id);
  const [book] = await db
    .update(books)
    .set(dto)
    .where(eq(books.id, id))
    .returning();
  return book;
}

export async function deleteBook(id: string) {
  await findBookOrThrow(id);
  await db.delete(books).where(eq(books.id, id));
}
