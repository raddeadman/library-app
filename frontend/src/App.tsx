import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { GalleryPage } from '@/components/app/GalleryPage'
import { BorrowListPage } from '@/components/app/BorrowListPage'
import { AdminPage } from '@/components/app/AdminPage'
import { LoginScreen } from '@/components/app/LoginScreen'
import { logout } from '@/lib/api'
import type { LoginResult } from '@/lib/api'

const SESSION_STORAGE_KEY = 'rbac-app-session'

function loadStoredSession(): LoginResult | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as LoginResult) : null
  } catch {
    return null
  }
}

function App() {
  const [session, setSession] = useState<LoginResult | null>(loadStoredSession)

  function handleLogin(result: LoginResult) {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(result))
    setSession(result)
  }

  function clearSession() {
    localStorage.removeItem(SESSION_STORAGE_KEY)
    setSession(null)
  }

  function handleLogout() {
    logout().catch(() => {})
    clearSession()
  }

  useEffect(() => {
    window.addEventListener('auth:unauthorized', clearSession)
    return () => window.removeEventListener('auth:unauthorized', clearSession)
  }, [])

  if (!session) {
    return <LoginScreen onLogin={handleLogin} />
  }

  const isAdmin = session.user.roles.includes('ADMIN')
  const isStaff = isAdmin || session.user.roles.includes('LIBRARIAN')

  return (
    <Routes>
      <Route path="/" element={<GalleryPage session={session} onLogout={handleLogout} />} />
      <Route path="/borrow-list" element={isStaff ? <BorrowListPage /> : <Navigate to="/" replace />} />
      <Route path="/admin" element={isAdmin ? <AdminPage /> : <Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
