import type { ReactNode } from 'react'
import { Show } from './control-flow'
import { useSession } from './session'
import type { RoleName } from './roles'

interface RoleGateProps {
  /** Renders children when the user holds *any* of these roles. */
  roles: readonly RoleName[]
  /** Rendered when the user holds none of `roles`. */
  fallback?: ReactNode
  children: ReactNode
}

/**
 * Declarative, `<Show>`-style gate on `useSession().hasRole(...roles)`.
 *
 * This is UI convenience, NOT security. The httpOnly cookie + server-side role
 * checks are the actual enforcement; the localStorage/session state RoleGate
 * reads is only display state. RoleGate decides what's worth *rendering* --
 * never treat it as a security boundary.
 */
export function RoleGate({ roles, fallback = null, children }: RoleGateProps) {
  const { hasRole } = useSession()
  return (
    <Show when={hasRole(...roles)} fallback={fallback}>
      {children}
    </Show>
  )
}
