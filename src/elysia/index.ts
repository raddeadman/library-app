import { swagger } from '@elysiajs/swagger';
import { Elysia } from 'elysia';
import { db } from './db';
import { roles } from '../drizzle/schema';

const PORT = Number(process.env.ELYSIA_PORT ?? 3212);

export const app = new Elysia()
  .use(swagger({ path: '/docs' }))
  .decorate('db', db)
  .get('/', () => ({ status: 'ok', runtime: 'bun+elysia' }))
  .get('/health/db', async () => {
    const rows = await db.select().from(roles);
    return { connected: true, roles: rows.map((r) => r.name) };
  })
  .listen(PORT);

console.log(
  `Elysia skeleton listening on http://localhost:${PORT} (Swagger at /docs)`,
);
