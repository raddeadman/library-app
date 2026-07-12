import { asc, eq } from 'drizzle-orm';
import { RoleName, roles, userRoles, users } from '../../drizzle/schema';
import { db } from '../db';
import { BadRequestError, ResourceNotFoundError } from '../errors';

export async function findUserOrThrow(id: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.id, id),
    with: { roles: { with: { role: true } } },
  });
  if (!user) throw new ResourceNotFoundError(`User ${id} not found`);
  return user;
}

export function findBorrowers() {
  return db
    .select({ id: users.id, name: users.name })
    .from(users)
    .innerJoin(userRoles, eq(userRoles.userId, users.id))
    .innerJoin(roles, eq(roles.id, userRoles.roleId))
    .where(eq(roles.name, RoleName.USER))
    .orderBy(asc(users.name));
}

export function findAllUsers() {
  return db.query.users.findMany({
    with: { roles: { with: { role: true } } },
    orderBy: [asc(users.createdAt)],
  });
}

export async function updateUser(
  id: string,
  dto: { name?: string; email?: string; phone?: string },
) {
  await findUserOrThrow(id);
  await db.update(users).set(dto).where(eq(users.id, id));
  return findUserOrThrow(id);
}

export async function changeUserRole(
  userId: string,
  role: RoleName,
  currentUserId: string,
) {
  if (userId === currentUserId) {
    throw new BadRequestError('You cannot change your own role');
  }

  await findUserOrThrow(userId);

  const roleRecord = await db.query.roles.findFirst({
    where: eq(roles.name, role),
  });
  if (!roleRecord) throw new ResourceNotFoundError(`Role ${role} not found`);

  await db.transaction(async (tx) => {
    await tx.delete(userRoles).where(eq(userRoles.userId, userId));
    await tx.insert(userRoles).values({ userId, roleId: roleRecord.id });
  });

  return findUserOrThrow(userId);
}
