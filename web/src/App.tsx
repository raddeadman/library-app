import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { GalleryPage } from '@/components/app/GalleryPage'
import { BorrowListPage } from '@/components/app/BorrowListPage'
import { AdminPage } from '@/components/app/AdminPage'
import { CalendarPage } from '@/components/app/CalendarPage'
import { StatsPage } from '@/components/app/StatsPage'
import { ComponentsPage } from '@/components/app/ComponentsPage'
import { LoginScreen } from '@/components/app/LoginScreen'
import { useAuthControllerLogout, useAuthControllerMe } from '@/lib/api/generated/auth/auth'
import type { AuthenticatedUserDto, LoginResponseDto } from '@/lib/api/generated/models'
import { SessionProvider } from '@/lib/session'
import { RoleGate } from '@/lib/role-gate'
import { ADMIN_ROLES, STAFF_ROLES } from '@/lib/roles'

const SESSION_STORAGE_KEY = 'rbac-app-session'

function loadStoredSession(): LoginResponseDto | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as LoginResponseDto) : null
  } catch {
    return null
  }
}

function App() {
  const [session, setSession] = useState<LoginResponseDto | null>(loadStoredSession)
  const logoutMutation = useAuthControllerLogout()

  function handleLogin(result: LoginResponseDto) {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(result))
    setSession(result)
  }

  function clearSession() {
    localStorage.removeItem(SESSION_STORAGE_KEY)
    setSession(null)
  }

  function handleLogout() {
    logoutMutation.mutate(undefined, { onSettled: clearSession })
  }

  useEffect(() => {
    window.addEventListener('auth:unauthorized', clearSession)
    return () => window.removeEventListener('auth:unauthorized', clearSession)
  }, [])

  // No stored session? The httpOnly cookie may still be valid (cleared
  // localStorage, a new device, or a headless browser driven purely by
  // cookies — e.g. boneyard's capture browser) — recover it via the
  // cookie-authenticated /auth/me before falling back to the login screen.
  const meQuery = useAuthControllerMe<AuthenticatedUserDto, unknown>({
    query: { enabled: !session, retry: false },
  })

  useEffect(() => {
    if (!meQuery.data) return
    const result: LoginResponseDto = { user: meQuery.data }
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(result))
    setSession(result)
  }, [meQuery.data])

  if (!session) {
    // Don't block the login screen on the recovery round-trip — render it
    // immediately. If the cookie turns out valid, the effect above promotes
    // meQuery.data into a session and this re-renders into the app.
    return <LoginScreen onLogin={handleLogin} />
  }

  return (
    <SessionProvider session={session}>
      <Routes>
        <Route path="/" element={<GalleryPage onLogout={handleLogout} />} />
        <Route
          path="/borrow-list"
          element={
            <RoleGate roles={STAFF_ROLES} fallback={<Navigate to="/" replace />}>
              <BorrowListPage />
            </RoleGate>
          }
        />
        <Route
          path="/calendar"
          element={
            <RoleGate roles={STAFF_ROLES} fallback={<Navigate to="/" replace />}>
              <CalendarPage />
            </RoleGate>
          }
        />
        <Route
          path="/admin"
          element={
            <RoleGate roles={ADMIN_ROLES} fallback={<Navigate to="/" replace />}>
              <AdminPage />
            </RoleGate>
          }
        />
        <Route
          path="/stats"
          element={
            <RoleGate roles={ADMIN_ROLES} fallback={<Navigate to="/" replace />}>
              <StatsPage />
            </RoleGate>
          }
        />
        <Route
          path="/components"
          element={
            <RoleGate roles={ADMIN_ROLES} fallback={<Navigate to="/" replace />}>
              <ComponentsPage />
            </RoleGate>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </SessionProvider>
  )
}

export default App
