import { Elysia, t } from 'elysia';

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

export const bookSchema = t.Object({
  id: t.String({ format: 'uuid' }),
  title: t.String(),
  author: t.String(),
  isbn: t.Union([t.String(), t.Null()]),
  copies: t.Integer(),
  createdAt: t.String({ format: 'date-time' }),
});

export const bookAvailabilitySchema = t.Object({
  id: t.String({ format: 'uuid' }),
  title: t.String(),
  author: t.String(),
  isbn: t.Union([t.String(), t.Null()]),
  copies: t.Integer(),
  createdAt: t.String({ format: 'date-time' }),
  activeBorrows: t.Integer(),
  availableCopies: t.Integer(),
});

export const booksModels = new Elysia().model({
  BookDto: bookSchema,
  BookAvailabilityDto: bookAvailabilitySchema,
  CreateBookDto: createBookBodySchema,
  UpdateBookDto: updateBookBodySchema,
});
