import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../features/auth/auth-context'

interface NavItem {
  to: string
  label: string
  managerOnly?: boolean
  end?: boolean
}

// Grows as steps add screens. Employee-facing first, then manager tools.
const NAV: NavItem[] = [
  { to: '/', label: 'Home', end: true },
  { to: '/record', label: 'My record' },
  { to: '/sales', label: 'Sales' },
  { to: '/leave', label: 'Leave' },
  { to: '/notices', label: 'Notices' },
  { to: '/profile', label: 'Profile' },
  { to: '/today', label: 'Today', managerOnly: true },
  { to: '/qr', label: 'QR', managerOnly: true },
  { to: '/approvals', label: 'Approvals', managerOnly: true },
  { to: '/announcements', label: 'Announce', managerOnly: true },
  { to: '/employees', label: 'Employees', managerOnly: true },
  { to: '/coverage', label: 'Coverage', managerOnly: true },
  { to: '/reports', label: 'Reports', managerOnly: true },
  { to: '/admin', label: 'Admin', managerOnly: true },
]

export function AppShell() {
  const { employee, isManager, signOut } = useAuth()
  const items = NAV.filter((n) => !n.managerOnly || isManager)

  return (
    <div className="min-h-screen">
      <header className="nav">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <span className="text-lg font-semibold text-brand">Chitra Cars</span>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-ink-soft sm:inline">{employee?.name}</span>
            <button className="btn btn-ghost text-sm" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-3 pb-2">
          {items.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-pill px-3 py-1.5 text-sm font-semibold transition ${
                  isActive ? 'bg-accent text-white' : 'text-ink-soft hover:bg-ceramic'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
