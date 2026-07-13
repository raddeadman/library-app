import { Elysia, t } from 'elysia';
import { paginatedResponseSchema, paginationQuerySchema } from '../pagination';

export const lendBookBodySchema = t.Object(
  {
    bookId: t.String({ format: 'uuid' }),
    userId: t.String({ format: 'uuid' }),
    borrowPeriod: t.Integer({ minimum: 1 }),
  },
  { additionalProperties: false },
);

const borrowedUserSchema = t.Object({
  id: t.String({ format: 'uuid' }),
  name: t.String(),
  email: t.String(),
  phone: t.Union([t.String(), t.Null()]),
  createdAt: t.String({ format: 'date-time' }),
  updatedAt: t.String({ format: 'date-time' }),
});

export const borrowedRecordSchema = t.Object({
  id: t.String({ format: 'uuid' }),
  bookUuid: t.String({ format: 'uuid' }),
  userId: t.String({ format: 'uuid' }),
  dateBorrowed: t.String({ format: 'date-time' }),
  borrowPeriod: t.Integer(),
  returnedAt: t.Union([t.String({ format: 'date-time' }), t.Null()]),
  book: t.Ref('BookDto'),
  user: t.Optional(borrowedUserSchema),
});

export const borrowedPageSchema = paginatedResponseSchema(borrowedRecordSchema);

export const borrowedListQuerySchema = paginationQuerySchema;

export const borrowedModels = new Elysia().model({
  BorrowedRecordDto: borrowedRecordSchema,
  BorrowedPageDto: borrowedPageSchema,
  LendBookDto: lendBookBodySchema,
});
