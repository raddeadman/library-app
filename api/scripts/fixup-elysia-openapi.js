#!/usr/bin/env node
/**
 * @elysiajs/swagger (v1.3.1) emits an OpenAPI document with several shapes
 * that are valid JSON Schema 2020-12 but not valid OpenAPI 3.0 -- Orval's
 * spec validator rejects the raw document outright. This rewrites those
 * shapes in place so Orval can consume it.
 *
 * Usage: node scripts/fixup-elysia-openapi.js <in.json> <out.json>
 *
 * Fixes applied:
 * - t.Enum(...) -> anyOf: [{const, type}, ...]  =>  { type, enum: [...] }
 * - t.Union([X, t.Null()]) -> anyOf: [X, {type:'null'}]  =>  { ...X, nullable: true }
 * - Array response schemas sometimes get their own keys (`items`, etc.)
 *   spread directly onto the Response Object alongside a valid `content`,
 *   which the OpenAPI Response Object schema doesn't allow -- stripped.
 * - multipart/form-data and text/plain response/request content-type
 *   variants are auto-generated for every route regardless of what it
 *   actually accepts, and make Orval generate 2-3x duplicate models per
 *   endpoint -- only application/json is kept.
 * - Elysia's `.model()` registry stamps every named schema (and, as a
 *   stray sibling, some Response Objects) with `$id`, a JSON Schema
 *   2020-12 keyword the OpenAPI 3.0 Schema/Response Object doesn't
 *   allow -- stripped wherever it appears.
 * - `t.Ref('Name')` used inside another schema's properties (as opposed
 *   to directly as a route's `response`/`body`) serializes as a bare
 *   `$ref: "Name"` instead of a JSON pointer -- rewritten to
 *   `#/components/schemas/Name`.
 * - `t.Integer(...)` always serializes as a numeric-string/integer
 *   `anyOf` pair (for query-string coercion), which makes Orval type
 *   every plain integer field as `string | number` -- collapsed to
 *   just the integer branch.
 */
const fs = require('fs');

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head'];
const STRAY_SCHEMA_KEYS = ['items', 'properties', 'type', 'required', 'anyOf', 'enum', 'format', '$id'];

function fixDialect(node) {
  if (Array.isArray(node)) {
    node.forEach(fixDialect);
    return;
  }
  if (node && typeof node === 'object') {
    if ('$id' in node) delete node.$id;

    if (
      typeof node.$ref === 'string' &&
      !node.$ref.startsWith('#') &&
      !node.$ref.includes('/')
    ) {
      node.$ref = `#/components/schemas/${node.$ref}`;
    }

    if (
      Array.isArray(node.anyOf) &&
      node.anyOf.length > 0 &&
      node.anyOf.every((n) => n && typeof n === 'object' && 'const' in n && 'type' in n)
    ) {
      const type = node.anyOf[0].type;
      const values = node.anyOf.map((n) => n.const);
      delete node.anyOf;
      node.type = type;
      node.enum = values;
      return;
    }
    if (
      Array.isArray(node.anyOf) &&
      node.anyOf.length === 2 &&
      node.anyOf.some((n) => n && n.type === 'null')
    ) {
      const real = node.anyOf.find((n) => n.type !== 'null');
      delete node.anyOf;
      Object.assign(node, real, { nullable: true });
      fixDialect(node);
      return;
    }
    if (
      Array.isArray(node.anyOf) &&
      node.anyOf.length === 2 &&
      node.anyOf.some((n) => n && n.type === 'string' && n.format === 'integer') &&
      node.anyOf.some((n) => n && n.type === 'integer')
    ) {
      const real = node.anyOf.find((n) => n.type === 'integer');
      delete node.anyOf;
      Object.assign(node, real);
      return;
    }
    for (const key of Object.keys(node)) {
      fixDialect(node[key]);
    }
  }
}

function keepOnlyJson(content) {
  for (const contentType of Object.keys(content)) {
    if (contentType !== 'application/json') delete content[contentType];
  }
}

function fixResponseWrapping(doc) {
  for (const pathItem of Object.values(doc.paths || {})) {
    for (const method of HTTP_METHODS) {
      const operation = pathItem[method];
      if (!operation) continue;

      if (operation.requestBody?.content) {
        keepOnlyJson(operation.requestBody.content);
      }

      if (!operation.responses) continue;
      for (const [status, response] of Object.entries(operation.responses)) {
        if (!response) continue;

        if (response.content) {
          for (const key of STRAY_SCHEMA_KEYS) delete response[key];
          if (response.description === undefined) response.description = '';
          keepOnlyJson(response.content);
          continue;
        }

        const looksLikeBareSchema =
          'items' in response || 'properties' in response || 'type' in response;
        if (looksLikeBareSchema) {
          operation.responses[status] = {
            description: '',
            content: { 'application/json': { schema: response } },
          };
        } else if (response.description === undefined) {
          response.description = '';
        }
      }
    }
  }
}

function fixDocument(doc) {
  fixResponseWrapping(doc);
  fixDialect(doc);
  return doc;
}

module.exports = { fixDocument };

if (require.main === module) {
  const inPath = process.argv[2];
  const outPath = process.argv[3];

  if (!inPath || !outPath) {
    console.error(
      'Usage: node scripts/fixup-elysia-openapi.js <in.json> <out.json>',
    );
    process.exit(1);
  }

  const doc = JSON.parse(fs.readFileSync(inPath, 'utf8'));
  fixDocument(doc);
  fs.writeFileSync(outPath, JSON.stringify(doc, null, 2));
  console.log('Fixed OpenAPI spec written to', outPath);
}
