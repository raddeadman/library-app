import { t } from 'elysia';

export const lendBookBodySchema = t.Object(
  {
    bookId: t.String({ format: 'uuid' }),
    userId: t.String({ format: 'uuid' }),
    borrowPeriod: t.Integer({ minimum: 1 }),
  },
  { additionalProperties: false },
);
