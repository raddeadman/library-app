import { jwt } from '@elysiajs/jwt';
import { eq } from 'drizzle-orm';
import { Elysia } from 'elysia';
import { users } from '../../drizzle/schema';
import { db } from '../db';
import type { AuthUser } from './guard';

export const ACCESS_TOKEN_COOKIE = 'access_token';

export const currentUserPlugin = new Elysia({ name: 'current-user' })
  .use(
    jwt({
      name: 'jwt',
      secret: process.env.JWT_SECRET ?? '',
    }),
  )
  .derive(
    { as: 'global' },
    async ({
      cookie,
      jwt,
      headers,
    }): Promise<{ authUser: AuthUser | null }> => {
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
    },
  );
