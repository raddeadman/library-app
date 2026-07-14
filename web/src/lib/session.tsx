import { createContext, useContext, useMemo } from 'react'
import type { ReactNode } from 'react'
import type { LoginResponseDto } from './api/generated/models'
import type { RoleName } from './roles'

interface SessionContextValue {
  /** The authenticated session (bootstrap + ownership stays in `App`). */
  session: LoginResponseDto
  /** The current user's roles -- a user may hold several at once. */
  roles: RoleName[]
  /**
   * The single place role membership is derived. Multi-role aware: returns
   * true if the user holds *any* of the passed roles.
   */
  hasRole: (...roles: RoleName[]) => boolean
}

const SessionContext = createContext<SessionContextValue | null>(null)

/**
 * Wraps the authenticated app so descendants can read `{ session, roles, hasRole }`
 * via `useSession()` instead of prop-drilling `session` through the tree. Session
 * *ownership* (localStorage bootstrap, `auth:unauthorized` handling) remains in `App`;
 * this only exposes the already-owned session for reading.
 */
export function SessionProvider({
  session,
  children,
}: {
  session: LoginResponseDto
  children: ReactNode
}) {
  const value = useMemo<SessionContextValue>(() => {
    const roles = session.user.roles
    return {
      session,
      roles,
      hasRole: (...wanted) => wanted.some((role) => roles.includes(role)),
    }
  }, [session])

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used within a <SessionProvider>')
  return ctx
}
