import { AuthenticatedUserDtoRolesItem } from './api/generated/models'

/**
 * The single source of role names for the frontend. `RoleName` and the `Role`
 * value both come from the Orval-generated client -- never hand-write
 * `'ADMIN' | 'LIBRARIAN' | 'USER'` string literals; reference these instead so
 * the set stays in lockstep with the backend's OpenAPI spec.
 */
export type RoleName = AuthenticatedUserDtoRolesItem

/** Runtime enum object (`Role.ADMIN`, `Role.LIBRARIAN`, ...) re-exported from the generated client. */
export const Role = AuthenticatedUserDtoRolesItem

/** Every assignable role, as a tuple (drives `z.enum` and role <Select>s in the admin UI). */
export const ROLES = [Role.ADMIN, Role.LIBRARIAN, Role.USER] as const

/** Roles that can reach staff-only areas (circulation desk, due calendar). */
export const STAFF_ROLES: RoleName[] = [Role.ADMIN, Role.LIBRARIAN]

/** Roles that can reach admin-only areas (administration, stats, components). */
export const ADMIN_ROLES: RoleName[] = [Role.ADMIN]
