import { describe, expect, test } from 'bun:test';
import { RoleName } from '../../src/drizzle/schema';
import {
  requireAuth,
  requireRoles,
  type AuthUser,
} from '../../src/elysia/auth/guard';
import { ForbiddenError, UnauthorizedError } from '../../src/elysia/errors';

const user: AuthUser = {
  id: 'user-1',
  name: 'Uma User',
  email: 'user@example.com',
  roles: [RoleName.USER],
};

describe('requireAuth', () => {
  test('returns the user when present', () => {
    expect(requireAuth(user)).toBe(user);
  });

  test('throws Unauthorized when null', () => {
    expect(() => requireAuth(null)).toThrow(UnauthorizedError);
  });
});

describe('requireRoles', () => {
  test('passes when the user has one of the required roles', () => {
    expect(requireRoles(user, RoleName.USER, RoleName.ADMIN)).toBe(user);
  });

  test('throws Forbidden when the user lacks every required role', () => {
    expect(() =>
      requireRoles(user, RoleName.ADMIN, RoleName.LIBRARIAN),
    ).toThrow(ForbiddenError);
  });

  test('throws Unauthorized (not Forbidden) when not logged in', () => {
    expect(() => requireRoles(null, RoleName.ADMIN)).toThrow(UnauthorizedError);
  });

  test('resolves correctly for a user holding multiple roles', () => {
    const multiRoleUser: AuthUser = {
      ...user,
      roles: [RoleName.USER, RoleName.LIBRARIAN],
    };
    expect(requireRoles(multiRoleUser, RoleName.LIBRARIAN)).toBe(multiRoleUser);
  });
});
