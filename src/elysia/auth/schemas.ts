import { t } from 'elysia';
import { RoleName } from '../../drizzle/schema';

export const loginBodySchema = t.Object(
  {
    username: t.String(),
    password: t.String({ minLength: 6 }),
  },
  { additionalProperties: false },
);

export const loginResponseSchema = t.Object({
  user: t.Object({
    id: t.String({ format: 'uuid' }),
    name: t.String(),
    email: t.String(),
    roles: t.Array(t.Enum(RoleName)),
  }),
});

export const meResponseSchema = t.Object({
  id: t.String({ format: 'uuid' }),
  name: t.String(),
  email: t.String(),
  roles: t.Array(t.Enum(RoleName)),
});

export const successResponseSchema = t.Object({ success: t.Boolean() });
