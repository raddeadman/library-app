import { useState } from 'react'
import type { FormEvent } from 'react'
import { login } from '@/lib/api'
import type { LoginResult } from '@/lib/api'

interface LoginScreenProps {
  onLogin: (session: LoginResult) => void
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const result = await login(username, password)
      onLogin(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-full flex-col items-center justify-center overflow-hidden bg-[#05060a] px-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_-10%,rgba(129,90,255,0.22),transparent_60%),radial-gradient(60%_50%_at_100%_110%,rgba(56,189,248,0.14),transparent_60%)]"
      />

      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-indigo-300/70">A shelf that spins</p>
          <h1 className="mt-4 bg-gradient-to-b from-white to-white/60 bg-clip-text text-4xl font-semibold tracking-tight text-transparent">
            The Book Carousel
          </h1>
          <p className="mt-3 text-sm text-slate-400">Sign in to browse the catalog.</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-md"
        >
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs text-slate-400" htmlFor="login-username">
                Username
              </label>
              <input
                id="login-username"
                required
                autoFocus
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-indigo-400/60 focus:ring-4 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-indigo-400/60 focus:ring-4 focus:ring-indigo-500/20"
              />
            </div>

            {error && <p className="text-sm text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600">
          admin / admin123 &middot; librarian / librarian123 &middot; user / user123
        </p>
      </div>
    </div>
  )
}
