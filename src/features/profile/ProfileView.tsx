import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/auth-context'
import { listWeeklyOffRules } from '../../data/weeklyOffs'
import { getSettings } from '../../data/settings'
import { getBalances, listLeaveTypes } from '../../data/leave'
import { qk } from '../../data/queryKeys'
import { todayIso, parseIso } from '../../lib/dates'
import { effectiveOffDays, formatOffDays } from '../../lib/weeklyOff'
import { Card, PageTitle, Skeleton } from '../../components/ui'

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className="text-ink-soft">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  )
}

export function ProfileView() {
  const { employee, isManager } = useAuth()
  const employeeId = employee!.id
  const year = parseIso(todayIso()).year

  const offRulesQ = useQuery({ queryKey: qk.weeklyOffs(employeeId), queryFn: () => listWeeklyOffRules(employeeId) })
  const settingsQ = useQuery({ queryKey: qk.settings, queryFn: getSettings })
  const balancesQ = useQuery({ queryKey: qk.balances(employeeId, year), queryFn: () => getBalances(employeeId, year) })
  const typesQ = useQuery({ queryKey: qk.leaveTypes, queryFn: listLeaveTypes })

  const offDays = offRulesQ.data ? effectiveOffDays(offRulesQ.data, todayIso()) : []
  const shift = settingsQ.data
    ? `${settingsQ.data.workdayStart.slice(0, 5)} start · ${settingsQ.data.graceMinutes} min grace`
    : '—'

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="My profile" subtitle="Your details, schedule and balances" />

      <Card>
        <h2 className="mb-1 text-base font-semibold">Details</h2>
        <div className="divide-y divide-ceramic">
          <Row label="Name" value={employee!.name} />
          <Row label="Phone" value={employee!.phone ?? '—'} />
          <Row label="Role" value={isManager ? 'Manager' : 'Employee'} />
          <Row label="Joined" value={employee!.joinDate} />
        </div>
      </Card>

      <Card>
        <h2 className="mb-1 text-base font-semibold">Schedule</h2>
        {offRulesQ.isLoading || settingsQ.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : (
          <div className="divide-y divide-ceramic">
            <Row label="Weekly off" value={formatOffDays(offDays)} />
            <Row label="Shift" value={shift} />
          </div>
        )}
        <p className="mt-2 text-xs text-ink-soft">Weekly-off changes are made by a manager and apply going forward.</p>
      </Card>

      <Card>
        <h2 className="mb-1 text-base font-semibold">Leave balance ({year})</h2>
        {balancesQ.isLoading || typesQ.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : (
          <div className="divide-y divide-ceramic">
            {typesQ.data?.map((t) => {
              const bal = balancesQ.data?.find((b) => b.leaveTypeId === t.id)
              return <Row key={t.id} label={t.name} value={String(bal ? bal.remaining : t.annualQuota)} />
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
