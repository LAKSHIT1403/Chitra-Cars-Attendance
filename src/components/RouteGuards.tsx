import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../features/auth/auth-context'
import { Spinner } from './ui'

function FullScreenSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center text-accent">
      <Spinner />
    </div>
  )
}

/** Requires a signed-in user with an employee profile. */
export function RequireAuth() {
  const { status, employee } = useAuth()

  if (status === 'loading') return <FullScreenSpinner />
  if (status === 'signedOut') return <Navigate to="/login" replace />

  if (!employee) {
    return (
      <main className="mx-auto max-w-sm px-5 py-16 text-center">
        <h1 className="text-xl font-semibold text-brand">Almost there</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Your login works, but you don't have an employee profile yet. Ask a manager
          to add you to the roster.
        </p>
      </main>
    )
  }
  return <Outlet />
}

/** Requires the signed-in user to be a manager. */
export function RequireManager() {
  const { status, isManager } = useAuth()
  if (status === 'loading') return <FullScreenSpinner />
  if (!isManager) return <Navigate to="/" replace />
  return <Outlet />
}
