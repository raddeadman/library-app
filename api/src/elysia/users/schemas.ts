import { Elysia, t } from 'elysia';
import { RoleName } from '../../drizzle/schema';
import { paginatedResponseSchema, paginationQuerySchema } from '../pagination';

export const updateUserBodySchema = t.Object(
  {
    name: t.Optional(t.String()),
    email: t.Optional(t.String({ format: 'email' })),
    phone: t.Optional(t.String()),
  },
  { additionalProperties: false },
);

export const setRolesBodySchema = t.Object(
  {
    roles: t.Array(t.Enum(RoleName), { minItems: 1 }),
  },
  { additionalProperties: false },
);

export const roleObjectSchema = t.Object({
  id: t.String({ format: 'uuid' }),
  name: t.Enum(RoleName),
});

export const userRoleSchema = t.Object({
  id: t.String({ format: 'uuid' }),
  userId: t.String({ format: 'uuid' }),
  roleId: t.String({ format: 'uuid' }),
  role: t.Ref('RoleDto'),
});

export const userSchema = t.Object({
  id: t.String({ format: 'uuid' }),
  name: t.String(),
  email: t.String(),
  phone: t.Union([t.String(), t.Null()]),
  createdAt: t.String({ format: 'date-time' }),
  updatedAt: t.String({ format: 'date-time' }),
  roles: t.Array(t.Ref('UserRoleDto')),
});

export const borrowerSchema = t.Object({
  id: t.String({ format: 'uuid' }),
  name: t.String(),
});

export const userPageSchema = paginatedResponseSchema(userSchema);

export const userListQuerySchema = paginationQuerySchema;

export const usersModels = new Elysia().model({
  RoleDto: roleObjectSchema,
  UserRoleDto: userRoleSchema,
  UserDto: userSchema,
  UserPageDto: userPageSchema,
  BorrowerDto: borrowerSchema,
  UpdateUserDto: updateUserBodySchema,
  SetRolesDto: setRolesBodySchema,
});
