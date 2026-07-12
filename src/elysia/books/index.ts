import { and, asc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { books, borrowed, RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireRoles } from '../auth/guard';
import { db } from '../db';
import { ResourceNotFoundError } from '../errors';
import {
  bookAvailabilitySchema,
  bookSchema,
  createBookBodySchema,
  findAllQuerySchema,
  updateBookBodySchema,
} from './schemas';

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

async function findBookOrThrow(id: string) {
  const book = await db.query.books.findFirst({ where: eq(books.id, id) });
  if (!book) throw new ResourceNotFoundError(`Book ${id} not found`);
  return book;
}

export const booksModule = new Elysia({ prefix: '/books', tags: ['books'] })
  .use(currentUserPlugin)
  .get(
    '/',
    async ({ query }) => {
      const trimmed = query.search?.trim();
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
    },
    { query: findAllQuerySchema, response: t.Array(bookSchema) },
  )
  .get(
    '/isbn/:isbn',
    async ({ params }) => {
      const book = await db.query.books.findFirst({
        where: eq(books.isbn, params.isbn),
      });
      if (!book) {
        throw new ResourceNotFoundError(
          `No book with ISBN ${params.isbn} in the catalog`,
        );
      }

      const [{ activeBorrows }] = await db
        .select({ activeBorrows: sql<number>`count(*)::int` })
        .from(borrowed)
        .where(
          and(eq(borrowed.bookUuid, book.id), isNull(borrowed.returnedAt)),
        );

      return {
        ...toBookDto(book),
        activeBorrows,
        availableCopies: book.copies - activeBorrows,
      };
    },
    { response: bookAvailabilitySchema },
  )
  .get(
    '/:id',
    async ({ params }) => toBookDto(await findBookOrThrow(params.id)),
    {
      response: bookSchema,
    },
  )
  .post(
    '/',
    async ({ body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      const [book] = await db.insert(books).values(body).returning();
      return toBookDto(book);
    },
    { body: createBookBodySchema, response: bookSchema },
  )
  .patch(
    '/:id',
    async ({ params, body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      await findBookOrThrow(params.id);
      const [book] = await db
        .update(books)
        .set(body)
        .where(eq(books.id, params.id))
        .returning();
      return toBookDto(book);
    },
    { body: updateBookBodySchema, response: bookSchema },
  )
  .delete(
    '/:id',
    async ({ params, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      await findBookOrThrow(params.id);
      await db.delete(books).where(eq(books.id, params.id));
    },
    { response: t.Void() },
  );
