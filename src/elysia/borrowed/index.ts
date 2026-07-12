import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { books, borrowed, RoleName, users } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireAuth, requireRoles } from '../auth/guard';
import { db } from '../db';
import {
  BadRequestError,
  ForbiddenError,
  ResourceNotFoundError,
} from '../errors';
import { borrowedRecordSchema, lendBookBodySchema } from './schemas';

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

export const borrowedModule = new Elysia({
  prefix: '/borrowed',
  tags: ['borrowed'],
})
  .use(currentUserPlugin)
  .get(
    '/',
    async ({ authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      const rows = await db.query.borrowed.findMany({
        with: { book: true, user: true },
        orderBy: [desc(borrowed.dateBorrowed)],
      });
      return rows.map(toBorrowedRecordDto);
    },
    { response: t.Array(borrowedRecordSchema) },
  )
  .get(
    '/me',
    async ({ authUser }) => {
      const user = requireAuth(authUser);
      const rows = await db.query.borrowed.findMany({
        where: eq(borrowed.userId, user.id),
        with: { book: true },
        orderBy: [desc(borrowed.dateBorrowed)],
      });
      return rows.map(toBorrowedRecordDto);
    },
    { response: t.Array(borrowedRecordSchema) },
  )
  .post(
    '/lend',
    async ({ body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);

      const book = await db.query.books.findFirst({
        where: eq(books.id, body.bookId),
      });
      if (!book)
        throw new ResourceNotFoundError(`Book ${body.bookId} not found`);

      const user = await db.query.users.findFirst({
        where: eq(users.id, body.userId),
      });
      if (!user)
        throw new ResourceNotFoundError(`User ${body.userId} not found`);

      const [{ activeBorrows }] = await db
        .select({ activeBorrows: sql<number>`count(*)::int` })
        .from(borrowed)
        .where(
          and(eq(borrowed.bookUuid, body.bookId), isNull(borrowed.returnedAt)),
        );
      if (activeBorrows >= book.copies) {
        throw new BadRequestError(`No copies of "${book.title}" available`);
      }

      const [created] = await db
        .insert(borrowed)
        .values({
          bookUuid: body.bookId,
          userId: body.userId,
          borrowPeriod: body.borrowPeriod,
        })
        .returning();

      const record = await fetchBorrowedWithBookAndUser(created.id);
      return toBorrowedRecordDto(record!);
    },
    { body: lendBookBodySchema, response: borrowedRecordSchema },
  )
  .patch(
    '/:id/return',
    async ({ params, authUser }) => {
      const currentUser = requireAuth(authUser);

      const record = await db.query.borrowed.findFirst({
        where: eq(borrowed.id, params.id),
      });
      if (!record)
        throw new ResourceNotFoundError(`Borrow record ${params.id} not found`);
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
        .where(eq(borrowed.id, params.id));

      const updated = await fetchBorrowedWithBookAndUser(params.id);
      return toBorrowedRecordDto(updated!);
    },
    { response: borrowedRecordSchema },
  );
