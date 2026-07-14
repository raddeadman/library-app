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

  const isAdmin = session.user.roles.includes('ADMIN')
  const isStaff = isAdmin || session.user.roles.includes('LIBRARIAN')

  return (
    <Routes>
      <Route path="/" element={<GalleryPage session={session} onLogout={handleLogout} />} />
      <Route path="/borrow-list" element={isStaff ? <BorrowListPage /> : <Navigate to="/" replace />} />
      <Route path="/calendar" element={isStaff ? <CalendarPage /> : <Navigate to="/" replace />} />
      <Route path="/admin" element={isAdmin ? <AdminPage /> : <Navigate to="/" replace />} />
      <Route path="/stats" element={isAdmin ? <StatsPage /> : <Navigate to="/" replace />} />
      <Route path="/components" element={isAdmin ? <ComponentsPage /> : <Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
