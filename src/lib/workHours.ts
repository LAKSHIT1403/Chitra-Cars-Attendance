// Pure work-hours math from an attendance row's punches. Durations are timezone-
// agnostic (differences between UTC instants), so no local-time surprises. A day
// with no check-out has no computable worked total yet.

import type { AttendanceRecord } from '../types/domain'

const MS_PER_MIN = 60_000

/** Minutes of the lunch break, or 0 if not a complete break. */
export function breakMinutes(rec: Pick<AttendanceRecord, 'breakStart' | 'breakEnd'>): number {
  if (!rec.breakStart || !rec.breakEnd) return 0
  const ms = new Date(rec.breakEnd).getTime() - new Date(rec.breakStart).getTime()
  return ms > 0 ? Math.round(ms / MS_PER_MIN) : 0
}

/**
 * Net worked minutes = (check-out − check-in) − lunch break. Returns null when the
 * day isn't complete (no check-in or no check-out yet) — the UI shows "—" then.
 */
export function netWorkedMinutes(
  rec: Pick<AttendanceRecord, 'checkInTime' | 'checkOutTime' | 'breakStart' | 'breakEnd'>,
): number | null {
  if (!rec.checkInTime || !rec.checkOutTime) return null
  const gross = new Date(rec.checkOutTime).getTime() - new Date(rec.checkInTime).getTime()
  if (gross <= 0) return 0
  const net = Math.round(gross / MS_PER_MIN) - breakMinutes(rec)
  return net > 0 ? net : 0
}

/** Format an ISO timestamp as a local clock time like "9:32 AM", or "—" if null. */
export function formatClock(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

/** Format a minute count as "7h 45m" (or "45m" under an hour, "0m" for zero). */
export function formatDuration(mins: number | null): string {
  if (mins == null) return '—'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}
