import { describe, expect, test } from 'bun:test';
import {
  availableCopies,
  hasAvailableCopies,
} from '../../src/elysia/availability';

describe('availableCopies', () => {
  test('subtracts active borrows from total copies', () => {
    expect(availableCopies(5, 2)).toBe(3);
  });

  test('goes negative if somehow over-borrowed', () => {
    expect(availableCopies(2, 3)).toBe(-1);
  });
});

describe('hasAvailableCopies', () => {
  test('true when copies remain', () => {
    expect(hasAvailableCopies(2, 1)).toBe(true);
  });

  test('false when fully borrowed out', () => {
    expect(hasAvailableCopies(2, 2)).toBe(false);
  });

  test('false when over-borrowed', () => {
    expect(hasAvailableCopies(1, 5)).toBe(false);
  });
});
