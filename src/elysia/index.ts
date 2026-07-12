import { swagger } from '@elysiajs/swagger';
import { Elysia } from 'elysia';
import { authModule } from './auth';
import { booksModule } from './books';
import { borrowedModule } from './borrowed';
import { db } from './db';
import { roles } from '../drizzle/schema';
import { HttpError } from './errors';
import { usersModule } from './users';

const PORT = Number(process.env.ELYSIA_PORT ?? 3212);

export const app = new Elysia({ normalize: false })
  .use(
    swagger({
      path: '/docs',
      documentation: {
        info: {
          title: 'Public Library API',
          description:
            'RBAC-protected API for browsing, lending, and returning books.',
          version: '1.0',
        },
        components: {
          securitySchemes: {
            'access-token': {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
            },
          },
        },
      },
    }),
  )
  .onError(({ code, error, set }) => {
    if (error instanceof HttpError) {
      set.status = error.statusCode;
      return {
        statusCode: error.statusCode,
        message: error.message,
        error: error.error,
      };
    }
    if (code === 'VALIDATION') {
      set.status = 400;
      const messages = error.all.map((e) => e.summary);
      return {
        statusCode: 400,
        message: messages.length ? messages : error.message,
        error: 'Bad Request',
      };
    }
    if (code === 'NOT_FOUND') {
      set.status = 404;
      return { statusCode: 404, message: 'Not Found', error: 'Not Found' };
    }
    set.status = 500;
    return {
      statusCode: 500,
      message: 'Internal server error',
      error: 'Internal Server Error',
    };
  })
  .decorate('db', db)
  .get('/', () => ({ status: 'ok', runtime: 'bun+elysia' }), {
    detail: { hide: true },
  })
  .get(
    '/health/db',
    async () => {
      const rows = await db.select().from(roles);
      return { connected: true, roles: rows.map((r) => r.name) };
    },
    { detail: { hide: true } },
  )
  .use(authModule)
  .use(usersModule)
  .use(booksModule)
  .use(borrowedModule)
  .listen(PORT);

console.log(
  `Elysia skeleton listening on http://localhost:${PORT} (Swagger at /docs)`,
);
