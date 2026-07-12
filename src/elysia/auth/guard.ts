import { RoleName } from '../../drizzle/schema';
import { ForbiddenError, UnauthorizedError } from '../errors';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  roles: RoleName[];
}

export function requireAuth(authUser: AuthUser | null): AuthUser {
  if (!authUser) throw new UnauthorizedError();
  return authUser;
}

export function requireRoles(
  authUser: AuthUser | null,
  ...roles: RoleName[]
): AuthUser {
  const user = requireAuth(authUser);
  if (!roles.some((r) => user.roles.includes(r))) {
    throw new ForbiddenError(
      `Requires one of the following roles: ${roles.join(', ')}`,
    );
  }
  return user;
}
