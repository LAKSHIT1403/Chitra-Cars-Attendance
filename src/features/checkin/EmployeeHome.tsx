import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/auth-context'
import { checkInGeo, checkOut, startBreak, endBreak, getRecordForDate } from '../../data/attendance'
import { getBalances, listLeaveTypes } from '../../data/leave'
import { listWeeklyOffRules } from '../../data/weeklyOffs'
import { listAnnouncements } from '../../data/announcements'
import { getLeaderboard } from '../../data/sales'
import { qk } from '../../data/queryKeys'
import { todayIso, parseIso, monthName } from '../../lib/dates'
import { formatPercentage } from '../../lib/percentage'
import { effectiveOffDays, formatOffDays } from '../../lib/weeklyOff'
import { netWorkedMinutes, breakMinutes, formatClock, formatDuration } from '../../lib/workHours'
import { getBrowserPosition } from './geolocation'
import { useMonthlyRecord } from '../records/useMonthlyRecord'
import { Banner, Button, Card, Spinner } from '../../components/ui'
import { StatusBadge, LateBadge, OffDayWorkedBadge } from '../../components/StatusBadge'

/** Try to read GPS but never block on it — check-out/break work off-site. */
async function tryPosition(): Promise<{ lat: number; lng: number } | undefined> {
  try {
    return await getBrowserPosition()
  } catch {
    return undefined
  }
}

export function EmployeeHome() {
  const { employee } = useAuth()
  const queryClient = useQueryClient()
  const today = todayIso()
  const { year, month } = parseIso(today)
  const employeeId = employee!.id

  const todayRecordQ = useQuery({
    queryKey: qk.recordForDate(employeeId, today),
    queryFn: () => getRecordForDate(employeeId, today),
  })
  const monthly = useMonthlyRecord(employeeId, year, month)
  const balancesQ = useQuery({ queryKey: qk.balances(employeeId, year), queryFn: () => getBalances(employeeId, year) })
  const typesQ = useQuery({ queryKey: qk.leaveTypes, queryFn: listLeaveTypes })
  const offRulesQ = useQuery({ queryKey: qk.weeklyOffs(employeeId), queryFn: () => listWeeklyOffRules(employeeId) })
  const announcementsQ = useQuery({ queryKey: qk.announcements, queryFn: listAnnouncements })
  const leaderboardQ = useQuery({ queryKey: qk.leaderboard(year, month), queryFn: () => getLeaderboard(year, month) })

  function invalidateToday() {
    void queryClient.invalidateQueries({ queryKey: qk.recordForDate(employeeId, today) })
    void queryClient.invalidateQueries({ queryKey: ['records'] })
    void queryClient.invalidateQueries({ queryKey: ['record'] })
  }

  const checkIn = useMutation({
    mutationFn: async () => {
      const pos = await getBrowserPosition()
      return checkInGeo(pos.lat, pos.lng)
    },
    onSuccess: invalidateToday,
  })
  const beginBreak = useMutation({ mutationFn: () => startBreak(), onSuccess: invalidateToday })
  const finishBreak = useMutation({ mutationFn: () => endBreak(), onSuccess: invalidateToday })
  const doCheckOut = useMutation({
    mutationFn: async () => checkOut(await tryPosition()),
    onSuccess: invalidateToday,
  })

  const record = todayRecordQ.data
  const alreadyCheckedIn = !!record
  const onLunch = !!record?.breakStart && !record?.breakEnd
  const checkedOut = !!record?.checkOutTime
  const todayEntry = monthly.days.find((d) => d.date === today)

  const offToday = offRulesQ.data ? effectiveOffDays(offRulesQ.data, today) : []
  const isOffToday = offToday.includes(new Date(today).getUTCDay())

  const myRank = leaderboardQ.data?.find((r) => r.employeeId === employeeId)
  const anyError = checkIn.error || beginBreak.error || finishBreak.error || doCheckOut.error

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-brand">Hello, {employee!.name.split(' ')[0]}</h1>
        <p className="text-sm text-ink-soft">
          {new Date(today).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        {offRulesQ.data && (
          <p className="mt-0.5 text-xs text-ink-soft">
            Your weekly off: <span className="font-semibold text-ink">{formatOffDays(offToday)}</span>
            {isOffToday && <span className="ml-1 text-gold-ink">· today is your off day</span>}
          </p>
        )}
      </div>

      {/* Day timeline / check-in card */}
      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-ink-soft">Today</span>
          {todayRecordQ.isLoading ? (
            <Spinner />
          ) : todayEntry ? (
            <span className="flex items-center gap-1.5">
              <StatusBadge status={todayEntry.resolved.status} />
              {todayEntry.resolved.late && <LateBadge />}
              {todayEntry.resolved.workedOnOffDay && <OffDayWorkedBadge />}
            </span>
          ) : null}
        </div>

        {!alreadyCheckedIn ? (
          <>
            <Button size="lg" block loading={checkIn.isPending} onClick={() => checkIn.mutate()}>
              Check in
            </Button>
            <p className="text-center text-xs text-ink-soft">
              Uses your phone's GPS — you must be at the showroom.
            </p>
          </>
        ) : (
          <>
            {/* Punch timeline */}
            <ol className="flex flex-col gap-2 text-sm">
              <li className="flex items-center justify-between">
                <span className="text-ink-soft">Checked in</span>
                <span className="font-semibold">
                  {formatClock(record!.checkInTime)}
                  {record!.late && <span className="ml-1 text-danger">· late</span>}
                </span>
              </li>
              {record!.breakStart && (
                <li className="flex items-center justify-between">
                  <span className="text-ink-soft">Lunch</span>
                  <span className="font-semibold">
                    {formatClock(record!.breakStart)} – {record!.breakEnd ? formatClock(record!.breakEnd) : '…'}
                    {record!.breakEnd && <span className="ml-1 text-ink-soft">({formatDuration(breakMinutes(record!))})</span>}
                  </span>
                </li>
              )}
              {record!.checkOutTime && (
                <li className="flex items-center justify-between">
                  <span className="text-ink-soft">Checked out</span>
                  <span className="font-semibold">{formatClock(record!.checkOutTime)}</span>
                </li>
              )}
              {checkedOut && (
                <li className="flex items-center justify-between border-t border-ceramic pt-2">
                  <span className="text-ink-soft">Net hours worked</span>
                  <span className="font-semibold text-brand">{formatDuration(netWorkedMinutes(record!))}</span>
                </li>
              )}
            </ol>

            {/* Actions */}
            {checkedOut ? (
              <Banner tone="success">Day complete — see you tomorrow!</Banner>
            ) : (
              <div className="flex flex-wrap gap-2">
                {!record!.breakStart && (
                  <Button variant="outline" loading={beginBreak.isPending} onClick={() => beginBreak.mutate()}>
                    Start lunch
                  </Button>
                )}
                {onLunch && (
                  <Button variant="outline" loading={finishBreak.isPending} onClick={() => finishBreak.mutate()}>
                    End lunch
                  </Button>
                )}
                <Button loading={doCheckOut.isPending} disabled={onLunch} onClick={() => doCheckOut.mutate()}>
                  Check out
                </Button>
                {onLunch && <p className="w-full text-xs text-ink-soft">End your lunch break before checking out.</p>}
              </div>
            )}
          </>
        )}

        {anyError && <Banner tone="error">{(anyError as Error).message}</Banner>}
      </Card>

      {/* This month + leave */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-sm font-semibold text-ink-soft">{monthName(month)} attendance</p>
          {monthly.isLoading ? (
            <div className="mt-2"><Spinner /></div>
          ) : monthly.stats ? (
            <>
              <p className="mt-1 text-4xl font-semibold text-brand">
                {formatPercentage(monthly.stats.percentage)}
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                {monthly.stats.present}/{monthly.stats.workingDays} working days present
                {monthly.stats.late > 0 && ` · ${monthly.stats.late} late`}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">—</p>
          )}
          <Link to="/record" className="mt-3 inline-block text-sm font-semibold text-accent hover:underline">
            View my record →
          </Link>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink-soft">Leave balance</p>
            <Link to="/leave" className="text-sm font-semibold text-accent hover:underline">Request →</Link>
          </div>
          {balancesQ.data && typesQ.data ? (
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {typesQ.data.map((t) => {
                const bal = balancesQ.data.find((b) => b.leaveTypeId === t.id)
                return (
                  <li key={t.id} className="flex justify-between">
                    <span>{t.name}</span>
                    <span className="font-semibold">{bal ? bal.remaining : t.annualQuota}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="mt-2"><Spinner /></div>
          )}
        </Card>
      </div>

      {/* Sales rank + announcements */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink-soft">{monthName(month)} sales</p>
            <Link to="/sales" className="text-sm font-semibold text-accent hover:underline">Log a sale →</Link>
          </div>
          {leaderboardQ.data ? (
            myRank ? (
              <>
                <p className="mt-1 text-3xl font-semibold text-brand">#{myRank.rank}</p>
                <p className="mt-1 text-xs text-ink-soft">
                  {myRank.salesCount} {myRank.salesCount === 1 ? 'car' : 'cars'} sold · of {leaderboardQ.data.length} on the team
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-ink-soft">No sales logged yet this month.</p>
            )
          ) : (
            <div className="mt-2"><Spinner /></div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-ink-soft">Notices</p>
            <Link to="/notices" className="text-sm font-semibold text-accent hover:underline">All →</Link>
          </div>
          {announcementsQ.data ? (
            announcementsQ.data.length > 0 ? (
              <ul className="mt-2 flex flex-col gap-2 text-sm">
                {announcementsQ.data.slice(0, 3).map((a) => (
                  <li key={a.id}>
                    <span className="font-semibold">{a.pinned && '📌 '}{a.title}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink-soft">No notices right now.</p>
            )
          ) : (
            <div className="mt-2"><Spinner /></div>
          )}
        </Card>
      </div>
    </div>
  )
}
