import { Elysia, t } from 'elysia';
import { RoleName } from '../../drizzle/schema';

export const loginBodySchema = t.Object(
  {
    username: t.String(),
    password: t.String({ minLength: 6 }),
  },
  { additionalProperties: false },
);

export const authenticatedUserSchema = t.Object({
  id: t.String({ format: 'uuid' }),
  name: t.String(),
  email: t.String(),
  roles: t.Array(t.Enum(RoleName)),
});

export const loginResponseSchema = t.Object({
  user: t.Ref('AuthenticatedUserDto'),
});

export const successResponseSchema = t.Object({ success: t.Boolean() });

export const authModels = new Elysia().model({
  LoginDto: loginBodySchema,
  AuthenticatedUserDto: authenticatedUserSchema,
  LoginResponseDto: loginResponseSchema,
  SuccessResponseDto: successResponseSchema,
});
