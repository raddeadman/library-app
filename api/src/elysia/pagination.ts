import { and, eq, gt, lt, or, type SQL } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { t, type TSchema } from 'elysia';
import { BadRequestError } from './errors';

export const DEFAULT_PAGE_SIZE = 200;
export const MAX_PAGE_SIZE = 500;

export interface PageCursor {
  ts: Date;
  id: string;
}

export function encodeCursor(cursor: PageCursor): string {
  return Buffer.from(
    JSON.stringify({ ts: cursor.ts.toISOString(), id: cursor.id }),
  ).toString('base64url');
}

export function decodeCursor(raw: string): PageCursor {
  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    );
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof (parsed as Record<string, unknown>).ts !== 'string' ||
      typeof (parsed as Record<string, unknown>).id !== 'string'
    ) {
      throw new Error('malformed cursor');
    }
    const { ts, id } = parsed as { ts: string; id: string };
    return { ts: new Date(ts), id };
  } catch {
    throw new BadRequestError('Invalid cursor');
  }
}

// Keyset condition for a compound (timestamp, id) sort key, ties broken by id.
export function cursorCondition(
  tsCol: PgColumn,
  idCol: PgColumn,
  cursor: PageCursor | undefined,
  direction: 'asc' | 'desc',
): SQL | undefined {
  if (!cursor) return undefined;
  const cmp = direction === 'asc' ? gt : lt;
  return or(
    cmp(tsCol, cursor.ts),
    and(eq(tsCol, cursor.ts), cmp(idCol, cursor.id)),
  );
}

export function buildPage<Row extends Record<string, unknown>>(
  rows: Row[],
  pageSize: number,
  getCursor: (row: Row) => PageCursor,
): { items: Row[]; nextCursor: string | null } {
  const hasMore = rows.length > pageSize;
  const items = hasMore ? rows.slice(0, pageSize) : rows;
  const nextCursor = hasMore
    ? encodeCursor(getCursor(items[items.length - 1]))
    : null;
  return { items, nextCursor };
}

export const paginationQuerySchema = t.Object({
  pageSize: t.Optional(t.Integer({ minimum: 1, maximum: MAX_PAGE_SIZE })),
  cursor: t.Optional(t.String()),
});

export function paginatedResponseSchema<T extends TSchema>(item: T) {
  return t.Object({
    items: t.Array(item),
    nextCursor: t.Union([t.String(), t.Null()]),
  });
}

export function resolvePageSize(pageSize?: number): number {
  return pageSize ?? DEFAULT_PAGE_SIZE;
}
