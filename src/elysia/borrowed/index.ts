import { Elysia } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireAuth, requireRoles } from '../auth/guard';
import * as borrowedService from './service';
import { lendBookBodySchema } from './schemas';

export const borrowedModule = new Elysia({ prefix: '/borrowed' })
  .use(currentUserPlugin)
  .get('/', ({ authUser }) => {
    requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
    return borrowedService.findAllBorrowed();
  })
  .get('/me', ({ authUser }) => {
    const user = requireAuth(authUser);
    return borrowedService.findMyBorrowed(user.id);
  })
  .post(
    '/lend',
    ({ body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return borrowedService.lendBook(body);
    },
    { body: lendBookBodySchema },
  )
  .patch('/:id/return', ({ params, authUser }) => {
    const currentUser = requireAuth(authUser);
    return borrowedService.returnBorrowedBook(params.id, currentUser);
  });
