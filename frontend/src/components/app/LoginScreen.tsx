import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
    <div className="relative flex min-h-full flex-col items-center justify-center overflow-hidden bg-[#241a10] px-4">
      <div
        aria-hidden
        className="tablet-texture pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 w-full max-w-sm">
        <div className="mb-8 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-amber-300/70">Ex Libris</p>
          <h1 className="font-display mt-4 bg-gradient-to-b from-amber-100 to-amber-200/70 bg-clip-text text-4xl font-bold tracking-tight text-transparent">
            Public Library
          </h1>
          <p className="mt-3 text-sm text-stone-400">Present your card to enter the stacks.</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-amber-100/10 bg-amber-50/5 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-md"
        >
          <div className="space-y-4">
            <div>
              <Label className="mb-1 text-xs text-stone-400" htmlFor="login-username">
                Username
              </Label>
              <Input
                id="login-username"
                required
                autoFocus
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2.5 text-sm text-stone-100 focus-visible:border-amber-600/60 focus-visible:ring-amber-500/20"
              />
            </div>
            <div>
              <Label className="mb-1 text-xs text-stone-400" htmlFor="login-password">
                Password
              </Label>
              <Input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2.5 text-sm text-stone-100 focus-visible:border-amber-600/60 focus-visible:ring-amber-500/20"
              />
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <Button
              type="submit"
              disabled={loading}
              className="h-auto w-full bg-red-800 px-4 py-2.5 text-sm font-medium text-amber-50 hover:bg-red-700"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-stone-600">
          admin / admin123 &middot; librarian / librarian123 &middot; user / user123
        </p>
      </div>
    </div>
  )
}
