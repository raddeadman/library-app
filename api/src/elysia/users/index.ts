import { Elysia, t } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireRoles } from '../auth/guard';
import * as usersService from './service';
import { userListQuerySchema, usersModels } from './schemas';

export const usersModule = new Elysia({ prefix: '/users', tags: ['users'] })
  .use(currentUserPlugin)
  .use(usersModels)
  .get(
    '/borrowers',
    ({ authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return usersService.findBorrowers();
    },
    {
      response: t.Array(t.Ref('BorrowerDto')),
      detail: { operationId: 'usersControllerFindBorrowers' },
    },
  )
  .get(
    '/',
    ({ query, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN);
      return usersService.findAllUsers(query.pageSize, query.cursor);
    },
    {
      query: userListQuerySchema,
      response: 'UserPageDto',
      detail: { operationId: 'usersControllerFindAll' },
    },
  )
  .patch(
    '/:id',
    ({ params, body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN);
      return usersService.updateUser(params.id, body);
    },
    {
      body: 'UpdateUserDto',
      response: 'UserDto',
      detail: { operationId: 'usersControllerUpdate' },
    },
  )
  .patch(
    '/:id/role',
    ({ params, body, authUser }) => {
      const currentUser = requireRoles(authUser, RoleName.ADMIN);
      return usersService.changeUserRole(params.id, body.role, currentUser.id);
    },
    {
      body: 'ChangeRoleDto',
      response: 'UserDto',
      detail: { operationId: 'usersControllerChangeRole' },
    },
  );
