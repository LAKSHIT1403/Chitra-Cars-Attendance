// Per-day punches (in / lunch / out) and net worked hours for a month, plus the
// monthly total. Built from the same recordsByDate the calendar uses.

import type { IsoDate } from '../../lib/dates'
import { parseIso } from '../../lib/dates'
import { formatClock, formatDuration, netWorkedMinutes } from '../../lib/workHours'
import type { AttendanceRecord } from '../../types/domain'

export function Timesheet({ recordsByDate }: { recordsByDate: ReadonlyMap<IsoDate, AttendanceRecord> }) {
  // Only days with a check-in are worth listing; newest first.
  const rows = [...recordsByDate.values()]
    .filter((r) => r.checkInTime)
    .sort((a, b) => (a.date < b.date ? 1 : -1))

  const totalMinutes = rows.reduce((sum, r) => sum + (netWorkedMinutes(r) ?? 0), 0)

  if (rows.length === 0) {
    return <p className="text-sm text-ink-soft">No check-ins recorded this month yet.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-ink-soft">Timesheet</h3>
        <span className="text-sm text-ink-soft">
          Total this month: <span className="font-semibold text-brand">{formatDuration(totalMinutes)}</span>
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <thead>
            <tr className="text-xs font-semibold text-ink-soft">
              <th className="py-1 pr-3">Date</th>
              <th className="py-1 pr-3">In</th>
              <th className="py-1 pr-3">Lunch</th>
              <th className="py-1 pr-3">Out</th>
              <th className="py-1 text-right">Net</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const { day } = parseIso(r.date)
              const weekday = new Date(r.date).toLocaleDateString([], { weekday: 'short' })
              return (
                <tr key={r.id} className="border-t border-ceramic">
                  <td className="py-1.5 pr-3 whitespace-nowrap">
                    <span className="font-semibold">{day}</span> <span className="text-ink-soft">{weekday}</span>
                    {r.late && <span className="ml-1 text-danger">late</span>}
                  </td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{formatClock(r.checkInTime)}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap text-ink-soft">
                    {r.breakStart ? `${formatClock(r.breakStart)}–${r.breakEnd ? formatClock(r.breakEnd) : '…'}` : '—'}
                  </td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{formatClock(r.checkOutTime)}</td>
                  <td className="py-1.5 text-right font-semibold">{formatDuration(netWorkedMinutes(r))}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
