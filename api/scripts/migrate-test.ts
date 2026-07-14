import { config } from 'dotenv';

config({ path: '.env.test' });

import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

async function main() {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) {
    throw new Error(
      'DATABASE_URL_TEST not set -- copy api/.env.test.example to api/.env.test',
    );
  }
  const pool = new Pool({ connectionString: url });
  const db = drizzle(pool);
  await migrate(db, { migrationsFolder: './drizzle/migrations' });
  await pool.end();
  console.log('Test database migrated');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
