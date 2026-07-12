import { asc, eq } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { RoleName, roles, userRoles, users } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireRoles } from '../auth/guard';
import { db } from '../db';
import { BadRequestError, ResourceNotFoundError } from '../errors';
import {
  borrowerSchema,
  changeRoleBodySchema,
  updateUserBodySchema,
  userSchema,
} from './schemas';

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: Date;
  updatedAt: Date;
  roles: {
    id: string;
    userId: string;
    roleId: string;
    role: { id: string; name: RoleName };
  }[];
}

function toUserDto(user: UserRow) {
  return {
    ...user,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

async function findUserOrThrow(id: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.id, id),
    with: { roles: { with: { role: true } } },
  });
  if (!user) throw new ResourceNotFoundError(`User ${id} not found`);
  return user;
}

export const usersModule = new Elysia({ prefix: '/users', tags: ['users'] })
  .use(currentUserPlugin)
  .get(
    '/borrowers',
    ({ authUser }) => {
      requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
      return db
        .select({ id: users.id, name: users.name })
        .from(users)
        .innerJoin(userRoles, eq(userRoles.userId, users.id))
        .innerJoin(roles, eq(roles.id, userRoles.roleId))
        .where(eq(roles.name, RoleName.USER))
        .orderBy(asc(users.name));
    },
    { response: t.Array(borrowerSchema) },
  )
  .get(
    '/',
    async ({ authUser }) => {
      requireRoles(authUser, RoleName.ADMIN);
      const rows = await db.query.users.findMany({
        with: { roles: { with: { role: true } } },
        orderBy: [asc(users.createdAt)],
      });
      return rows.map(toUserDto);
    },
    { response: t.Array(userSchema) },
  )
  .patch(
    '/:id',
    async ({ params, body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN);
      await findUserOrThrow(params.id);
      await db.update(users).set(body).where(eq(users.id, params.id));
      return toUserDto(await findUserOrThrow(params.id));
    },
    { body: updateUserBodySchema, response: userSchema },
  )
  .patch(
    '/:id/role',
    async ({ params, body, authUser }) => {
      const currentUser = requireRoles(authUser, RoleName.ADMIN);
      if (params.id === currentUser.id) {
        throw new BadRequestError('You cannot change your own role');
      }

      await findUserOrThrow(params.id);

      const roleRecord = await db.query.roles.findFirst({
        where: eq(roles.name, body.role),
      });
      if (!roleRecord)
        throw new ResourceNotFoundError(`Role ${body.role} not found`);

      await db.transaction(async (tx) => {
        await tx.delete(userRoles).where(eq(userRoles.userId, params.id));
        await tx
          .insert(userRoles)
          .values({ userId: params.id, roleId: roleRecord.id });
      });

      return toUserDto(await findUserOrThrow(params.id));
    },
    { body: changeRoleBodySchema, response: userSchema },
  );
