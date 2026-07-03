import { Link } from 'react-router-dom'
import { Card, PageTitle } from '../../components/ui'

interface Tile {
  to: string
  title: string
  desc: string
}

const TILES: Tile[] = [
  { to: '/employees', title: 'Employees', desc: 'Roster, roles, weekly offs' },
  { to: '/holidays', title: 'Holidays', desc: 'Dealership holiday calendar' },
  { to: '/announcements', title: 'Announcements', desc: 'Post notices for the team' },
  { to: '/coverage', title: 'Coverage', desc: 'Who is off on which day' },
  { to: '/reports', title: 'Reports', desc: 'Monthly report + CSV export' },
  { to: '/settings', title: 'Settings', desc: 'Geofence, timings, leave quotas' },
  { to: '/corrections', title: 'Corrections log', desc: 'Every audited change' },
]

export function AdminHome() {
  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Admin" subtitle="Manage the attendance system" />
      <div className="grid gap-3 sm:grid-cols-2">
        {TILES.map((t) => (
          <Link key={t.to} to={t.to}>
            <Card className="transition hover:shadow-md">
              <p className="font-semibold text-accent">{t.title}</p>
              <p className="text-sm text-ink-soft">{t.desc}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
