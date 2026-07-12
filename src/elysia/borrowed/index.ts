import { Elysia, t } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireAuth, requireRoles } from '../auth/guard';
import * as borrowedService from './service';
import { borrowedRecordSchema, lendBookBodySchema } from './schemas';

export const borrowedModule = new Elysia({
  prefix: '/borrowed',
  tags: ['borrowed'],
})
  .use(currentUserPlugin)
  .get(
    '/',
    ({ authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return borrowedService.findAllBorrowed();
    },
    { response: t.Array(borrowedRecordSchema) },
  )
  .get(
    '/me',
    ({ authUser }) => {
      const user = requireAuth(authUser);
      return borrowedService.findMyBorrowed(user.id);
    },
    { response: t.Array(borrowedRecordSchema) },
  )
  .post(
    '/lend',
    ({ body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return borrowedService.lendBook(body);
    },
    { body: lendBookBodySchema, response: borrowedRecordSchema },
  )
  .patch(
    '/:id/return',
    ({ params, authUser }) => {
      const currentUser = requireAuth(authUser);
      return borrowedService.returnBorrowedBook(params.id, currentUser);
    },
    { response: borrowedRecordSchema },
  );
