import { afterAll, mock } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from '../src/drizzle/schema.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1d';
// Real bcrypt cost factors would noticeably slow down every test that logs in
// or creates a user -- see users/service.ts's hashPassword.
process.env.BCRYPT_ROUNDS = '4';

const client = new PGlite();
const testDb = drizzle(client, { schema });

await migrate(testDb, {
  migrationsFolder: `${import.meta.dir}/../drizzle/migrations`,
});

// Every module under test imports the shared `db` singleton (api/src/elysia/db.ts).
// Preloading this file (see bunfig.toml) before any test file runs lets us swap
// that singleton for an in-process pglite instance before anything else imports
// it, so tests never touch a real Postgres server -- no docker, no ports, no
// directory-dependent footgun.
void mock.module(`${import.meta.dir}/../src/elysia/db.ts`, () => ({
  db: testDb,
}));

// Without this, PGlite's WASM instance keeps the event loop alive after the
// last test finishes -- bun exits non-zero even though every test passed.
afterAll(() => client.close());
