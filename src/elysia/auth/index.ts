import { jwt } from '@elysiajs/jwt';
import * as bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import ms from 'ms';
import { credentials, users } from '../../drizzle/schema';
import { db } from '../db';
import { UnauthorizedError } from '../errors';

export const ACCESS_TOKEN_COOKIE = 'access_token';

function cookieMaxAgeSeconds() {
  const expiresIn = process.env.JWT_EXPIRES_IN ?? '1d';
  return Math.floor(ms(expiresIn as ms.StringValue) / 1000);
}

export const authModule = new Elysia({ prefix: '/auth' })
  .use(
    jwt({
      name: 'jwt',
      secret: process.env.JWT_SECRET ?? '',
    }),
  )
  .derive(async ({ cookie, jwt, headers }) => {
    const cookieValue = cookie[ACCESS_TOKEN_COOKIE]?.value;
    const token =
      typeof cookieValue === 'string'
        ? cookieValue
        : headers.authorization?.replace(/^Bearer\s+/i, '');
    if (!token) return { authUser: null };

    const payload = await jwt.verify(token);
    if (!payload) return { authUser: null };

    const dbUser = await db.query.users.findFirst({
      where: eq(users.id, String(payload.sub)),
      with: { roles: { with: { role: true } } },
    });
    if (!dbUser) return { authUser: null };

    return {
      authUser: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        roles: dbUser.roles.map((ur) => ur.role.name),
      },
    };
  })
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
      body: t.Object(
        {
          username: t.String(),
          password: t.String({ minLength: 6 }),
        },
        { additionalProperties: false },
      ),
    },
  )
  .post('/logout', ({ cookie }) => {
    cookie[ACCESS_TOKEN_COOKIE]?.remove();
    return { success: true };
  })
  .get('/me', ({ authUser }) => {
    if (!authUser) throw new UnauthorizedError();
    return authUser;
  });
