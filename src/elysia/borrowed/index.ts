import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import { Elysia } from 'elysia';
import { books, borrowed, RoleName, users } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireAuth, requireRoles } from '../auth/guard';
import { db } from '../db';
import {
  BadRequestError,
  ForbiddenError,
  ResourceNotFoundError,
} from '../errors';
import { lendBookBodySchema } from './schemas';

export const borrowedModule = new Elysia({ prefix: '/borrowed' })
  .use(currentUserPlugin)
  .get('/', ({ authUser }) => {
    requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
    return db.query.borrowed.findMany({
      with: { book: true, user: true },
      orderBy: [desc(borrowed.dateBorrowed)],
    });
  })
  .get('/me', ({ authUser }) => {
    const user = requireAuth(authUser);
    return db.query.borrowed.findMany({
      where: eq(borrowed.userId, user.id),
      with: { book: true },
      orderBy: [desc(borrowed.dateBorrowed)],
    });
  })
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

      return db.query.borrowed.findFirst({
        where: eq(borrowed.id, created.id),
        with: { book: true, user: true },
      });
    },
    { body: lendBookBodySchema },
  )
  .patch('/:id/return', async ({ params, authUser }) => {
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

    return db.query.borrowed.findFirst({
      where: eq(borrowed.id, params.id),
      with: { book: true, user: true },
    });
  });
