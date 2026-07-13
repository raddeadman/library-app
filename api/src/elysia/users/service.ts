import { asc, eq } from 'drizzle-orm';
import { RoleName, roles, userRoles, users } from '../../drizzle/schema';
import { db } from '../db';
import { BadRequestError, ResourceNotFoundError } from '../errors';
import {
  buildPage,
  cursorCondition,
  decodeCursor,
  resolvePageSize,
} from '../pagination';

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

export async function findAllUsers(pageSize?: number, cursor?: string) {
  const size = resolvePageSize(pageSize);
  const decoded = cursor ? decodeCursor(cursor) : undefined;
  const rows = await db.query.users.findMany({
    where: cursorCondition(users.createdAt, users.id, decoded, 'asc'),
    with: { roles: { with: { role: true } } },
    orderBy: [asc(users.createdAt), asc(users.id)],
    limit: size + 1,
  });
  const { items, nextCursor } = buildPage(rows, size, (r) => ({
    ts: r.createdAt,
    id: r.id,
  }));
  return { items: items.map(toUserDto), nextCursor };
}

export async function updateUser(
  id: string,
  dto: { name?: string; email?: string; phone?: string },
) {
  const [updated] = await db
    .update(users)
    .set(dto)
    .where(eq(users.id, id))
    .returning();
  if (!updated) throw new ResourceNotFoundError(`User ${id} not found`);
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

  const [userRows, roleRecord] = await Promise.all([
    db.select({ id: users.id }).from(users).where(eq(users.id, userId)),
    db.query.roles.findFirst({ where: eq(roles.name, role) }),
  ]);
  if (!userRows[0]) throw new ResourceNotFoundError(`User ${userId} not found`);
  if (!roleRecord) throw new ResourceNotFoundError(`Role ${role} not found`);

  await db.transaction(async (tx) => {
    await tx.delete(userRoles).where(eq(userRoles.userId, userId));
    await tx.insert(userRoles).values({ userId, roleId: roleRecord.id });
  });

  return findUserOrThrow(userId);
}
