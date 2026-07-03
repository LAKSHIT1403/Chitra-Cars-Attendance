import type { DayStatus } from '../../types/domain'
import { dayOfWeek, parseIso } from '../../lib/dates'
import type { DayEntry } from './useMonthlyRecord'

const DAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

const cellClass: Record<DayStatus, string> = {
  present: 'bg-mint text-brand',
  absent: 'bg-danger-tint text-danger',
  leave: 'bg-gold-lightest text-gold-ink',
  off: 'bg-ceramic text-ink-soft',
  holiday: 'bg-[#e7efec] text-house',
  unmarked: 'bg-neutral-cool text-ink-soft',
}

/** A month grid coloured by each day's resolved status. Read-only. */
export function MonthCalendar({
  days,
  onSelect,
}: {
  days: DayEntry[]
  onSelect?: (date: string) => void
}) {
  if (days.length === 0) return null
  const leading = dayOfWeek(days[0].date) // 0=Sun offset

  return (
    <div>
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-ink-soft">
        {DAY_HEADERS.map((h, i) => (
          <span key={i}>{h}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: leading }).map((_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map(({ date, resolved }) => {
          const dayNum = parseIso(date).day
          const inner = (
            <>
              <span className="text-sm font-semibold leading-none">{dayNum}</span>
              {resolved.late && <span className="mt-0.5 block h-1 w-1 rounded-full bg-[#7a5c00]" />}
            </>
          )
          const base = `flex aspect-square flex-col items-center justify-center rounded-lg ${cellClass[resolved.status]}`
          return onSelect ? (
            <button key={date} type="button" onClick={() => onSelect(date)} className={`${base} transition hover:ring-2 hover:ring-accent/40`}>
              {inner}
            </button>
          ) : (
            <div key={date} className={base}>
              {inner}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function CalendarLegend() {
  const items: Array<[DayStatus, string]> = [
    ['present', 'Present'],
    ['absent', 'Absent'],
    ['leave', 'Leave'],
    ['off', 'Off'],
    ['holiday', 'Holiday'],
    ['unmarked', 'Unmarked'],
  ]
  return (
    <div className="flex flex-wrap gap-2 text-xs text-ink-soft">
      {items.map(([status, label]) => (
        <span key={status} className={`badge badge-${status}`}>{label}</span>
      ))}
    </div>
  )
}
