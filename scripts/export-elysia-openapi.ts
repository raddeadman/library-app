#!/usr/bin/env bun
/**
 * Boots the Elysia app, fetches its swagger-generated OpenAPI document from
 * /docs/json, runs it through fixup-elysia-openapi.js, and writes the result
 * to docs/openapi.elysia.json. Run with `npm run elysia:openapi`.
 *
 * This is a staging artifact, not the frontend's spec of record -- Orval
 * still points at docs/openapi.json (Nest) until the migration cuts over.
 * See AGENTS.md step 5.
 */
import { fixDocument } from './fixup-elysia-openapi.js';

const OUT_PATH = new URL('../docs/openapi.elysia.json', import.meta.url);

async function main() {
  const { app } = await import('../src/elysia/index');
  const port = app.server?.port;
  if (!port) throw new Error('Elysia app did not start listening');

  const res = await fetch(`http://localhost:${port}/docs/json`);
  if (!res.ok) {
    throw new Error(
      `Failed to fetch OpenAPI spec: ${res.status} ${res.statusText}`,
    );
  }
  const doc = await res.json();
  fixDocument(doc);

  await Bun.write(OUT_PATH, JSON.stringify(doc, null, 2) + '\n');
  console.log('Elysia OpenAPI spec written to', OUT_PATH.pathname);

  await app.stop();
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
