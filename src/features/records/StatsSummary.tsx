import type { MonthlyStats } from '../../lib/calendar'
import { formatPercentage } from '../../lib/percentage'

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg bg-neutral-cool px-3 py-2 text-center">
      <p className="text-lg font-semibold text-ink">{value}</p>
      <p className="text-xs text-ink-soft">{label}</p>
    </div>
  )
}

export function StatsSummary({ stats }: { stats: MonthlyStats }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline gap-2">
        <span className="text-4xl font-semibold text-brand">{formatPercentage(stats.percentage)}</span>
        <span className="text-sm text-ink-soft">
          {stats.present}/{stats.workingDays} working days present
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        <Stat label="Present" value={stats.present} />
        <Stat label="Absent" value={stats.absent} />
        <Stat label="Leave" value={stats.leave} />
        <Stat label="Late" value={stats.late} />
        <Stat label="Off" value={stats.off} />
        <Stat label="Holiday" value={stats.holiday} />
      </div>
      {stats.workedOnOffDay > 0 && (
        <p className="text-xs text-gold-ink">
          Worked on {stats.workedOnOffDay} weekly-off {stats.workedOnOffDay === 1 ? 'day' : 'days'} (recorded; comp-off is a future feature).
        </p>
      )}
    </div>
  )
}
