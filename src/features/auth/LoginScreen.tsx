import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { signIn } from '../../data/auth'
import { useAuth } from './auth-context'
import { Button, Banner, Field, Input } from '../../components/ui'

export function LoginScreen() {
  const { refresh } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await signIn(email.trim(), password)
      await refresh()
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-5 py-10">
      <header className="text-center">
        <h1 className="text-3xl font-semibold text-brand">Chitra Cars</h1>
        <p className="mt-1 text-sm text-ink-soft">Employee Attendance</p>
      </header>

      <form className="card flex flex-col gap-4" onSubmit={onSubmit}>
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        {error && <Banner tone="error">{error}</Banner>}

        <Button type="submit" size="lg" block loading={busy}>
          Sign in
        </Button>
      </form>

      <p className="text-center text-xs text-ink-soft">
        Trouble signing in? Ask your manager to check your account.
      </p>
    </main>
  )
}
