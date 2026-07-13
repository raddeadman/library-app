import { asc, eq } from 'drizzle-orm';
import { RoleName, roles, userRoles, users } from '../../drizzle/schema';
import { db } from '../db';
import { BadRequestError, ResourceNotFoundError } from '../errors';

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

async function findRawUserOrThrow(id: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.id, id),
    with: { roles: { with: { role: true } } },
  });
  if (!user) throw new ResourceNotFoundError(`User ${id} not found`);
  return user;
}

export async function findUserOrThrow(id: string) {
  return toUserDto(await findRawUserOrThrow(id));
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

export async function findAllUsers() {
  const rows = await db.query.users.findMany({
    with: { roles: { with: { role: true } } },
    orderBy: [asc(users.createdAt)],
  });
  return rows.map(toUserDto);
}

export async function updateUser(
  id: string,
  dto: { name?: string; email?: string; phone?: string },
) {
  await findRawUserOrThrow(id);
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

  await findRawUserOrThrow(userId);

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
