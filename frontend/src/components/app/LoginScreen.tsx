import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useAuthControllerLogin } from '@/lib/api/generated/auth/auth'
import type { LoginResponseDto } from '@/lib/api/generated/models'
import { ApiError } from '@/lib/custom-fetch'

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type LoginFormValues = z.infer<typeof loginSchema>

interface LoginScreenProps {
  onLogin: (session: LoginResponseDto) => void
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [error, setError] = useState<string | null>(null)
  const loginMutation = useAuthControllerLogin()

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  })

  async function onSubmit(values: LoginFormValues) {
    setError(null)
    try {
      const result = await loginMutation.mutateAsync({ data: values })
      onLogin(result)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed')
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
          onSubmit={form.handleSubmit(onSubmit)}
          className="rounded-3xl border border-amber-100/10 bg-amber-50/5 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-md"
        >
          <FieldGroup>
            <Field>
              <FieldLabel className="text-xs text-stone-400" htmlFor="login-username">
                Username
              </FieldLabel>
              <Input
                id="login-username"
                autoFocus
                autoComplete="username"
                {...form.register('username')}
                className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2.5 text-sm text-stone-100 focus-visible:border-amber-600/60 focus-visible:ring-amber-500/20"
              />
              <FieldError errors={[form.formState.errors.username]} />
            </Field>
            <Field>
              <FieldLabel className="text-xs text-stone-400" htmlFor="login-password">
                Password
              </FieldLabel>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                {...form.register('password')}
                className="h-auto w-full border-amber-100/10 bg-amber-50/5 px-3 py-2.5 text-sm text-stone-100 focus-visible:border-amber-600/60 focus-visible:ring-amber-500/20"
              />
              <FieldError errors={[form.formState.errors.password]} />
            </Field>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <Button
              type="submit"
              disabled={loginMutation.isPending}
              className="h-auto w-full bg-red-800 px-4 py-2.5 text-sm font-medium text-amber-50 hover:bg-red-700"
            >
              {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
            </Button>
          </FieldGroup>
        </form>

        <p className="mt-6 text-center text-xs text-stone-600">
          admin / admin123 &middot; librarian / librarian123 &middot; user / user123
        </p>
      </div>
    </div>
  )
}
