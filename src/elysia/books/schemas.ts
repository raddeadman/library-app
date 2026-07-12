import { t } from 'elysia';

export const createBookBodySchema = t.Object(
  {
    title: t.String(),
    author: t.String(),
    isbn: t.Optional(t.String()),
    copies: t.Optional(t.Integer({ minimum: 1 })),
  },
  { additionalProperties: false },
);

export const updateBookBodySchema = t.Partial(createBookBodySchema);

export const findAllQuerySchema = t.Object({
  search: t.Optional(t.String()),
});
