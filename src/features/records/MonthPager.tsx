import { addMonths, monthName } from '../../lib/dates'

/** ‹ Month Year › pager. Never pages into the future. */
export function MonthPager({
  year,
  month,
  onChange,
}: {
  year: number
  month: number
  onChange: (next: { year: number; month: number }) => void
}) {
  const now = new Date()
  const isCurrentOrFuture = year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1)

  return (
    <div className="flex items-center justify-between">
      <button className="btn btn-ghost" onClick={() => onChange(addMonths(year, month, -1))} aria-label="Previous month">
        ‹
      </button>
      <span className="text-sm font-semibold">{monthName(month)} {year}</span>
      <button
        className="btn btn-ghost"
        onClick={() => onChange(addMonths(year, month, 1))}
        disabled={isCurrentOrFuture}
        aria-label="Next month"
      >
        ›
      </button>
    </div>
  )
}
