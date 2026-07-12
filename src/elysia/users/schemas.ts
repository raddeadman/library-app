import { t } from 'elysia';
import { RoleName } from '../../drizzle/schema';

export const updateUserBodySchema = t.Object(
  {
    name: t.Optional(t.String()),
    email: t.Optional(t.String({ format: 'email' })),
    phone: t.Optional(t.String()),
  },
  { additionalProperties: false },
);

export const changeRoleBodySchema = t.Object(
  {
    role: t.Enum(RoleName),
  },
  { additionalProperties: false },
);
