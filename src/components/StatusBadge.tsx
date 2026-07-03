import type { DayStatus } from '../types/domain'
import { statusLabel } from '../lib/dayStatus'

const badgeClass: Record<DayStatus, string> = {
  present: 'badge-present',
  absent: 'badge-absent',
  leave: 'badge-leave',
  off: 'badge-off',
  holiday: 'badge-holiday',
  unmarked: 'badge-unmarked',
}

export function StatusBadge({ status, label }: { status: DayStatus; label?: string }) {
  return <span className={`badge ${badgeClass[status]}`}>{label ?? statusLabel(status)}</span>
}

export function LateBadge() {
  return <span className="badge badge-late">Late</span>
}

export function OffDayWorkedBadge() {
  return <span className="badge badge-gold">Worked off-day</span>
}
