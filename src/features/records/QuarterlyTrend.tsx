import { addMonths, monthName, parseIso, todayIso } from '../../lib/dates'
import { formatPercentage } from '../../lib/percentage'
import { trend, trendLabel, type Trend } from '../../lib/trend'
import { useMonthlyRecord } from './useMonthlyRecord'
import { Card } from '../../components/ui'

const trendTone: Record<Trend, string> = {
  improving: 'badge-present',
  stable: 'badge-off',
  slipping: 'badge-absent',
}

/** Last 3 monthly percentages side by side + a simple trend indicator. */
export function QuarterlyTrend({ employeeId }: { employeeId: string }) {
  const now = parseIso(todayIso())
  const m0 = { year: now.year, month: now.month }
  const m1 = addMonths(m0.year, m0.month, -1)
  const m2 = addMonths(m0.year, m0.month, -2)

  // Fixed number of hooks, always in the same order.
  const r2 = useMonthlyRecord(employeeId, m2.year, m2.month)
  const r1 = useMonthlyRecord(employeeId, m1.year, m1.month)
  const r0 = useMonthlyRecord(employeeId, m0.year, m0.month)

  const series = [
    { label: monthName(m2.month), pct: r2.stats?.percentage ?? null },
    { label: monthName(m1.month), pct: r1.stats?.percentage ?? null },
    { label: monthName(m0.month), pct: r0.stats?.percentage ?? null },
  ]
  const t = trend(series.map((s) => s.pct))

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-ink-soft">Quarterly trend</p>
        <span className={`badge ${trendTone[t]}`}>{trendLabel(t)}</span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {series.map((s) => (
          <div key={s.label} className="rounded-lg bg-neutral-cool px-3 py-3 text-center">
            <p className="text-2xl font-semibold text-brand">{formatPercentage(s.pct)}</p>
            <p className="text-xs text-ink-soft">{s.label}</p>
          </div>
        ))}
      </div>
    </Card>
  )
}
