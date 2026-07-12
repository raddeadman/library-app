import { asc, eq } from 'drizzle-orm';
import { Elysia } from 'elysia';
import { RoleName, roles, userRoles, users } from '../../drizzle/schema';
import { currentUserPlugin } from '../auth/current-user';
import { requireRoles } from '../auth/guard';
import { db } from '../db';
import { BadRequestError, ResourceNotFoundError } from '../errors';
import { changeRoleBodySchema, updateUserBodySchema } from './schemas';

async function findUserOrThrow(id: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.id, id),
    with: { roles: { with: { role: true } } },
  });
  if (!user) throw new ResourceNotFoundError(`User ${id} not found`);
  return user;
}

export const usersModule = new Elysia({ prefix: '/users' })
  .use(currentUserPlugin)
  .get('/borrowers', ({ authUser }) => {
    requireRoles(authUser, RoleName.ADMIN, RoleName.LIBRARIAN);
    return db
      .select({ id: users.id, name: users.name })
      .from(users)
      .innerJoin(userRoles, eq(userRoles.userId, users.id))
      .innerJoin(roles, eq(roles.id, userRoles.roleId))
      .where(eq(roles.name, RoleName.USER))
      .orderBy(asc(users.name));
  })
  .get('/', ({ authUser }) => {
    requireRoles(authUser, RoleName.ADMIN);
    return db.query.users.findMany({
      with: { roles: { with: { role: true } } },
      orderBy: [asc(users.createdAt)],
    });
  })
  .patch(
    '/:id',
    async ({ params, body, authUser }) => {
      requireRoles(authUser, RoleName.ADMIN);
      await findUserOrThrow(params.id);
      await db.update(users).set(body).where(eq(users.id, params.id));
      return findUserOrThrow(params.id);
    },
    { body: updateUserBodySchema },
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

      return findUserOrThrow(params.id);
    },
    { body: changeRoleBodySchema },
  );
