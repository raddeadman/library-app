import { Elysia } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireRoles } from '../auth/guard';
import * as usersService from './service';
import { changeRoleBodySchema, updateUserBodySchema } from './schemas';

export const usersModule = new Elysia({ prefix: '/users' })
  .use(currentUserPlugin)
  .get('/borrowers', ({ authUser }) => {
    requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
    return usersService.findBorrowers();
  })
  .get('/', ({ authUser }) => {
    requireRoles(authUser, RoleName.ADMIN);
    return usersService.findAllUsers();
  })
  .patch(
    '/:id',
    ({ params, body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN);
      return usersService.updateUser(params.id, body);
    },
    { body: updateUserBodySchema },
  )
  .patch(
    '/:id/role',
    ({ params, body, authUser }) => {
      const currentUser = requireRoles(authUser, RoleName.ADMIN);
      return usersService.changeUserRole(params.id, body.role, currentUser.id);
    },
    { body: changeRoleBodySchema },
  );
