import { Elysia, t } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireAuth, requireRoles } from '../auth/guard';
import { booksModels } from '../books/schemas';
import * as borrowedService from './service';
import { borrowedModels } from './schemas';

export const borrowedModule = new Elysia({
  prefix: '/borrowed',
  tags: ['borrowed'],
})
  .use(currentUserPlugin)
  .use(booksModels)
  .use(borrowedModels)
  .get(
    '/',
    ({ authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return borrowedService.findAllBorrowed();
    },
    {
      response: t.Array(t.Ref('BorrowedRecordDto')),
      detail: { operationId: 'borrowedControllerFindAll' },
    },
  )
  .get(
    '/me',
    ({ authUser }) => {
      const user = requireAuth(authUser);
      return borrowedService.findMyBorrowed(user.id);
    },
    {
      response: t.Array(t.Ref('BorrowedRecordDto')),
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
