import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { app } from './app';

const PORT = Number(process.env.PORT ?? 3211);
const isProd = process.env.NODE_ENV === 'production';

app.listen(PORT);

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
