import { describe, expect, test } from 'bun:test';
import { RoleName } from '../../drizzle/schema';
import { createUser } from '../../../test/helpers/factories';
import { withFreshDb } from '../../../test/helpers/lifecycle';
import { BadRequestError } from '../errors';
import * as usersService from './service';

// Round-trips a multi-role edit through setUserRoles against this repo's
// standard in-process pglite test DB (see test/setup.mts) -- grant two roles,
// revoke one, restore it, and confirm the persisted DB state matches exactly.
// Uses the shared withFreshDb()/createUser() test helpers (test/helpers/*) so
// it gets a clean, seeded DB per test like every other suite in api/test/.
withFreshDb();

describe('setUserRoles', () => {
  test('round-trips a two-role edit: grant both, revoke one, restore it', async () => {
    const testUser = await createUser({ role: RoleName.USER });
    // A second user distinct from testUser, used as the "acting admin" so the
    // self-role-change guard doesn't interfere with the assertions below.
    const otherAdmin = await createUser({ role: RoleName.ADMIN });

    // Grant ADMIN + LIBRARIAN in one call.
    const granted = await usersService.setUserRoles(
      testUser.id,
      [RoleName.ADMIN, RoleName.LIBRARIAN],
      otherAdmin.id,
    );
    expect(granted.roles.map((r) => r.role.name).sort()).toEqual(
      [RoleName.ADMIN, RoleName.LIBRARIAN].sort(),
    );

    // Revoke LIBRARIAN, keeping only ADMIN.
    const revoked = await usersService.setUserRoles(
      testUser.id,
      [RoleName.ADMIN],
      otherAdmin.id,
    );
    expect(revoked.roles.map((r) => r.role.name)).toEqual([RoleName.ADMIN]);

    // Restore LIBRARIAN alongside ADMIN -- the full round-trip.
    const restored = await usersService.setUserRoles(
      testUser.id,
      [RoleName.ADMIN, RoleName.LIBRARIAN],
      otherAdmin.id,
    );
    expect(restored.roles.map((r) => r.role.name).sort()).toEqual(
      [RoleName.ADMIN, RoleName.LIBRARIAN].sort(),
    );

    // The DB state matches exactly what was requested -- no stray roles left
    // over from a delete-then-insert reconciliation gone wrong.
    const persisted = await usersService.findUserOrThrow(testUser.id);
    expect(persisted.roles.map((r) => r.role.name).sort()).toEqual(
      [RoleName.ADMIN, RoleName.LIBRARIAN].sort(),
    );
  });

  test('rejects changing your own roles', async () => {
    const testUser = await createUser({ role: RoleName.USER });

    let caught: unknown;
    try {
      await usersService.setUserRoles(
        testUser.id,
        [RoleName.ADMIN],
        testUser.id,
      );
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BadRequestError);
  });

  test('rejects an empty role set', async () => {
    const testUser = await createUser({ role: RoleName.USER });
    const otherAdmin = await createUser({ role: RoleName.ADMIN });

    let caught: unknown;
    try {
      await usersService.setUserRoles(testUser.id, [], otherAdmin.id);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BadRequestError);
  });

  test('dedupes repeated role names in the request', async () => {
    const testUser = await createUser({ role: RoleName.ADMIN });
    const otherAdmin = await createUser({ role: RoleName.ADMIN });

    const result = await usersService.setUserRoles(
      testUser.id,
      [RoleName.USER, RoleName.USER],
      otherAdmin.id,
    );
    expect(result.roles.map((r) => r.role.name)).toEqual([RoleName.USER]);
  });
});
