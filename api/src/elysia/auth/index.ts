import * as bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { Elysia } from 'elysia';
import ms from 'ms';
import { credentials } from '../../drizzle/schema';
import { db } from '../db';
import { UnauthorizedError } from '../errors';
import { ACCESS_TOKEN_COOKIE, currentUserPlugin } from './current-user';
import { requireAuth } from './guard';
import { authModels } from './schemas';

function cookieMaxAgeSeconds() {
  const expiresIn = process.env.JWT_EXPIRES_IN ?? '1d';
  return Math.floor(ms(expiresIn as ms.StringValue) / 1000);
}

export const authModule = new Elysia({ prefix: '/auth', tags: ['auth'] })
  .use(currentUserPlugin)
  .use(authModels)
  .post(
    '/login',
    async ({ body, jwt, cookie }) => {
      const credential = await db.query.credentials.findFirst({
        where: eq(credentials.username, body.username),
        with: { user: { with: { roles: { with: { role: true } } } } },
      });
      if (!credential) throw new UnauthorizedError('Invalid credentials');

      const passwordMatches = await bcrypt.compare(
        body.password,
        credential.passwordHash,
      );
      if (!passwordMatches) throw new UnauthorizedError('Invalid credentials');

      const roles = credential.user.roles.map((ur) => ur.role.name);
      const accessToken = await jwt.sign({
        sub: credential.user.id,
        username: credential.username,
        exp: process.env.JWT_EXPIRES_IN ?? '1d',
      });

      cookie[ACCESS_TOKEN_COOKIE].set({
        value: accessToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: cookieMaxAgeSeconds(),
        path: '/',
      });

      return {
        user: {
          id: credential.user.id,
          name: credential.user.name,
          email: credential.user.email,
          roles,
        },
      };
    },
    {
      body: 'LoginDto',
      response: 'LoginResponseDto',
      detail: { operationId: 'authControllerLogin' },
    },
  )
  .post(
    '/logout',
    ({ cookie }) => {
      cookie[ACCESS_TOKEN_COOKIE]?.remove();
      return { success: true };
    },
    {
      response: 'SuccessResponseDto',
      detail: { operationId: 'authControllerLogout' },
    },
  )
  .get('/me', ({ authUser }) => requireAuth(authUser), {
    response: 'AuthenticatedUserDto',
    detail: { operationId: 'authControllerMe' },
  });
