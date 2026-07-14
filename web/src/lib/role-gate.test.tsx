import { describe, expect, it } from 'bun:test'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RoleGate } from './role-gate'
import { SessionProvider } from './session'
import { Role } from './roles'
import type { RoleName } from './roles'
import type { LoginResponseDto } from './api/generated/models'

function sessionWith(roles: RoleName[]): LoginResponseDto {
  return { user: { id: 'u1', name: 'Test User', email: 'test@example.com', roles } }
}

function renderGate(roles: RoleName[], gate: ReactElement): string {
  return renderToStaticMarkup(<SessionProvider session={sessionWith(roles)}>{gate}</SessionProvider>)
}

describe('RoleGate', () => {
  it('renders children when the user holds the required role', () => {
    const markup = renderGate(
      [Role.ADMIN],
      <RoleGate roles={[Role.ADMIN]}>
        <span>secret</span>
      </RoleGate>,
    )
    expect(markup).toBe('<span>secret</span>')
  })

  it('renders children for a multi-role user matching either required role', () => {
    // A user holding ADMIN + LIBRARIAN passes a gate that accepts LIBRARIAN...
    const forLibrarian = renderGate(
      [Role.ADMIN, Role.LIBRARIAN],
      <RoleGate roles={[Role.LIBRARIAN]}>
        <span>desk</span>
      </RoleGate>,
    )
    expect(forLibrarian).toBe('<span>desk</span>')

    // ...and also a gate that accepts ADMIN.
    const forAdmin = renderGate(
      [Role.ADMIN, Role.LIBRARIAN],
      <RoleGate roles={[Role.ADMIN]}>
        <span>admin</span>
      </RoleGate>,
    )
    expect(forAdmin).toBe('<span>admin</span>')
  })

  it('renders children when any one of several accepted roles matches', () => {
    const markup = renderGate(
      [Role.LIBRARIAN],
      <RoleGate roles={[Role.ADMIN, Role.LIBRARIAN]}>
        <span>staff</span>
      </RoleGate>,
    )
    expect(markup).toBe('<span>staff</span>')
  })

  it('renders the fallback when the user holds none of the required roles', () => {
    const markup = renderGate(
      [Role.USER],
      <RoleGate roles={[Role.ADMIN]} fallback={<span>denied</span>}>
        <span>secret</span>
      </RoleGate>,
    )
    expect(markup).toBe('<span>denied</span>')
  })

  it('renders nothing when denied and no fallback is given', () => {
    const markup = renderGate(
      [Role.USER],
      <RoleGate roles={[Role.ADMIN]}>
        <span>secret</span>
      </RoleGate>,
    )
    expect(markup).toBe('')
  })
})
