import { describe, expect, test } from 'bun:test';
import {
  toBorrowedRecordDto,
  type BorrowedRow,
} from '../../src/elysia/borrowed/service';

function makeRow(overrides: Partial<BorrowedRow> = {}): BorrowedRow {
  return {
    id: 'borrow-1',
    bookUuid: 'book-1',
    userId: 'user-1',
    dateBorrowed: new Date('2026-01-01T00:00:00.000Z'),
    borrowPeriod: 14,
    returnedAt: null,
    book: {
      id: 'book-1',
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '9788381881654',
      copies: 2,
      createdAt: new Date('2025-01-01T00:00:00.000Z'),
    },
    ...overrides,
  };
}

describe('toBorrowedRecordDto', () => {
  test('serializes dates to ISO strings and omits user when absent', () => {
    const dto = toBorrowedRecordDto(makeRow());

    expect(dto.dateBorrowed).toBe('2026-01-01T00:00:00.000Z');
    expect(dto.returnedAt).toBeNull();
    expect(dto.book.createdAt).toBe('2025-01-01T00:00:00.000Z');
    expect(dto.user).toBeUndefined();
  });

  test('serializes returnedAt and nested user when present', () => {
    const dto = toBorrowedRecordDto(
      makeRow({
        returnedAt: new Date('2026-01-15T00:00:00.000Z'),
        user: {
          id: 'user-1',
          name: 'Uma User',
          email: 'user@example.com',
          phone: null,
          createdAt: new Date('2024-01-01T00:00:00.000Z'),
          updatedAt: new Date('2024-06-01T00:00:00.000Z'),
        },
      }),
    );

    expect(dto.returnedAt).toBe('2026-01-15T00:00:00.000Z');
    expect(dto.user).toEqual({
      id: 'user-1',
      name: 'Uma User',
      email: 'user@example.com',
      phone: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-06-01T00:00:00.000Z',
    });
  });
});
