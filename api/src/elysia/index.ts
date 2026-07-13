import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { Elysia } from 'elysia';
import { authModule } from './auth';
import { booksModule } from './books';
import { borrowedModule } from './borrowed';
import { db } from './db';
import { roles } from '../drizzle/schema';
import { HttpError } from './errors';
import { usersModule } from './users';

const PORT = Number(process.env.PORT ?? 3211);
const isProd = process.env.NODE_ENV === 'production';

const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Matches helmet()'s default header set (the Nest app's previous middleware),
// minus Content-Security-Policy for /docs -- Scalar's UI loads its assets
// from a CDN, which a default `script-src 'self'` CSP would block.
function securityHeaders(path: string) {
  const headers: Record<string, string> = {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Origin-Agent-Cluster': '?1',
    'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-DNS-Prefetch-Control': 'off',
    'X-Download-Options': 'noopen',
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Permitted-Cross-Domain-Policies': 'none',
    'X-XSS-Protection': '0',
  };
  if (!path.startsWith('/docs')) {
    headers['Content-Security-Policy'] =
      "default-src 'self';base-uri 'self';font-src 'self' https: data:;form-action 'self';frame-ancestors 'self';img-src 'self' data:;object-src 'none';script-src 'self';script-src-attr 'none';style-src 'self' https: 'unsafe-inline';upgrade-insecure-requests";
  }
  return headers;
}

export const app = new Elysia({ normalize: false })
  .use(cors({ origin: allowedOrigins, credentials: true }))
  .onRequest(({ set, request }) => {
    const path = new URL(request.url).pathname;
    Object.assign(set.headers, securityHeaders(path));
  })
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
  `Public Library API listening on http://localhost:${PORT}${isProd ? '' : ' (Swagger at /docs)'}`,
);

async function writeOpenApiSpec() {
  const { fixDocument } = await import('../../scripts/fixup-elysia-openapi.js');
  const res = await fetch(`http://localhost:${PORT}/docs/json`);
  if (!res.ok) return;
  const doc = (await res.json()) as Record<string, unknown>;
  fixDocument(doc);
  try {
    const docsDir = join(process.cwd(), 'docs');
    mkdirSync(docsDir, { recursive: true });
    writeFileSync(join(docsDir, 'openapi.json'), JSON.stringify(doc, null, 2));
  } catch {
    // Best-effort: skip if the filesystem is read-only.
  }
}

if (!isProd) void writeOpenApiSpec();
