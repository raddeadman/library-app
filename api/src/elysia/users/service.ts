import * as bcrypt from 'bcrypt';
import { asc, eq, inArray } from 'drizzle-orm';
import {
  credentials,
  RoleName,
  roles,
  userRoles,
  users,
} from '../../drizzle/schema';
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

// A real bcrypt cost factor is deliberately slow; test/setup.ts drops it via
// BCRYPT_ROUNDS so factory-created users don't dominate test runtime.
export async function hashPassword(password: string) {
  const rounds = Number(process.env.BCRYPT_ROUNDS ?? 10);
  return bcrypt.hash(password, rounds);
}

// The one place a user + credentials + role get created -- the factory helper,
// drizzle/seed.ts, and any future register endpoint all call this instead of
// each doing their own raw inserts.
export async function createUser(dto: {
  name: string;
  email: string;
  phone?: string;
  username: string;
  password: string;
  role: RoleName;
}) {
  const roleRecord = await db.query.roles.findFirst({
    where: eq(roles.name, dto.role),
  });
  if (!roleRecord)
    throw new ResourceNotFoundError(`Role ${dto.role} not found`);

  const passwordHash = await hashPassword(dto.password);

  const created = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        name: dto.name,
        email: dto.email,
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
      })
      .returning();
    await tx
      .insert(credentials)
      .values({ userId: user.id, username: dto.username, passwordHash });
    await tx
      .insert(userRoles)
      .values({ userId: user.id, roleId: roleRecord.id });
    return user;
  });

  return findUserOrThrow(created.id);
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

export async function setUserRoles(
  userId: string,
  roleNames: RoleName[],
  currentUserId: string,
) {
  if (userId === currentUserId) {
    throw new BadRequestError('You cannot change your own roles');
  }

  const uniqueRoleNames = [...new Set(roleNames)];
  if (uniqueRoleNames.length === 0) {
    throw new BadRequestError('At least one role is required');
  }

  const [userRows, roleRecords] = await Promise.all([
    db.select({ id: users.id }).from(users).where(eq(users.id, userId)),
    db.query.roles.findMany({ where: inArray(roles.name, uniqueRoleNames) }),
  ]);
  if (!userRows[0]) throw new ResourceNotFoundError(`User ${userId} not found`);
  if (roleRecords.length !== uniqueRoleNames.length) {
    throw new ResourceNotFoundError('One or more roles not found');
  }

  await db.transaction(async (tx) => {
    await tx.delete(userRoles).where(eq(userRoles.userId, userId));
    await tx
      .insert(userRoles)
      .values(
        roleRecords.map((roleRecord) => ({ userId, roleId: roleRecord.id })),
      );
  });

  return findUserOrThrow(userId);
}
