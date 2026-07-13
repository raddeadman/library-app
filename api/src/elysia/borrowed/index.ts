import { Elysia } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireAuth, requireRoles } from '../auth/guard';
import { booksModels } from '../books/schemas';
import * as borrowedService from './service';
import { borrowedListQuerySchema, borrowedModels } from './schemas';

export const borrowedModule = new Elysia({
  prefix: '/borrowed',
  tags: ['borrowed'],
})
  .use(currentUserPlugin)
  .use(booksModels)
  .use(borrowedModels)
  .get(
    '/',
    ({ query, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return borrowedService.findAllBorrowed(query.pageSize, query.cursor);
    },
    {
      query: borrowedListQuerySchema,
      response: 'BorrowedPageDto',
      detail: { operationId: 'borrowedControllerFindAll' },
    },
  )
  .get(
    '/me',
    ({ query, authUser }) => {
      const user = requireAuth(authUser);
      return borrowedService.findMyBorrowed(
        user.id,
        query.pageSize,
        query.cursor,
      );
    },
    {
      query: borrowedListQuerySchema,
      response: 'BorrowedPageDto',
      detail: { operationId: 'borrowedControllerFindMine' },
    },
  )
  .post(
    '/lend',
    ({ body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return borrowedService.lendBook(body);
    },
    {
      body: 'LendBookDto',
      response: 'BorrowedRecordDto',
      detail: { operationId: 'borrowedControllerLend' },
    },
  )
  .patch(
    '/:id/return',
    ({ params, authUser }) => {
      const currentUser = requireAuth(authUser);
      return borrowedService.returnBorrowedBook(params.id, currentUser);
    },
    {
      response: 'BorrowedRecordDto',
      detail: { operationId: 'borrowedControllerReturnBook' },
    },
  );
