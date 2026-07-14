import { config } from 'dotenv';

config({ path: '.env.test' });

if (!process.env.DATABASE_URL_TEST) {
  throw new Error(
    'DATABASE_URL_TEST not set -- copy api/.env.test.example to api/.env.test',
  );
}

// Every module under test imports the shared `db` singleton (api/src/elysia/db.ts),
// which reads DATABASE_URL at import time. Preloading this file (see bunfig.toml)
// before any test file runs is what makes that singleton point at the test DB
// instead of the dev DB.
process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
process.env.NODE_ENV = 'test';
