import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listEmployees } from '../../data/employees'
import { listRecordsForDate } from '../../data/attendance'
import { listAllApprovedLeaveInRange } from '../../data/leave'
import { listHolidaysInRange } from '../../data/holidays'
import { listAllWeeklyOffRules } from '../../data/weeklyOffs'
import { qk } from '../../data/queryKeys'
import { todayIso } from '../../lib/dates'
import { isWeeklyOff } from '../../lib/weeklyOff'
import { resolveDay } from '../../lib/dayStatus'
import type { AttendanceRecord, DayStatus, WeeklyOffRule } from '../../types/domain'
import { Banner, Card, PageTitle, Spinner } from '../../components/ui'
import { StatusBadge, LateBadge, OffDayWorkedBadge } from '../../components/StatusBadge'

function formatTime(iso: string | null): string {
  return iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
}

export function TodayView() {
  const today = todayIso()

  const employeesQ = useQuery({ queryKey: qk.employees, queryFn: () => listEmployees(false) })
  const recordsQ = useQuery({
    queryKey: qk.recordsForDate(today),
    queryFn: () => listRecordsForDate(today),
    refetchInterval: 30_000,
  })
  const leaveQ = useQuery({
    queryKey: qk.allApprovedLeaveRange(today, today),
    queryFn: () => listAllApprovedLeaveInRange(today, today),
  })
  const holidaysQ = useQuery({ queryKey: qk.holidaysInRange(today, today), queryFn: () => listHolidaysInRange(today, today) })
  const rulesQ = useQuery({ queryKey: qk.allWeeklyOffs, queryFn: listAllWeeklyOffRules })

  const resolved = useMemo(() => {
    if (!employeesQ.data || !recordsQ.data || !leaveQ.data || !holidaysQ.data || !rulesQ.data) return null

    const recordByEmp = new Map<string, AttendanceRecord>(recordsQ.data.map((r) => [r.employeeId, r]))
    const onLeave = new Set(leaveQ.data.map((l) => l.employeeId))
    const isHolidayToday = holidaysQ.data.length > 0
    const rulesByEmp = new Map<string, WeeklyOffRule[]>()
    for (const rule of rulesQ.data) {
      const arr = rulesByEmp.get(rule.employeeId) ?? []
      arr.push(rule)
      rulesByEmp.set(rule.employeeId, arr)
    }

    return employeesQ.data.map((emp) => ({
      employee: emp,
      day: resolveDay({
        isHoliday: isHolidayToday,
        isApprovedLeave: onLeave.has(emp.id),
        isWeeklyOff: isWeeklyOff(rulesByEmp.get(emp.id) ?? [], today),
        record: recordByEmp.get(emp.id) ?? null,
      }),
    }))
  }, [employeesQ.data, recordsQ.data, leaveQ.data, holidaysQ.data, rulesQ.data, today])

  const counts = useMemo(() => {
    const c: Record<DayStatus, number> = { present: 0, absent: 0, leave: 0, off: 0, holiday: 0, unmarked: 0 }
    resolved?.forEach((r) => { c[r.day.status]++ })
    return c
  }, [resolved])

  const summary = useMemo(() => {
    const parts: string[] = []
    if (counts.present) parts.push(`${counts.present} present`)
    if (counts.leave) parts.push(`${counts.leave} on leave`)
    if (counts.off) parts.push(`${counts.off} weekly off`)
    if (counts.holiday) parts.push(`${counts.holiday} holiday`)
    if (counts.absent) parts.push(`${counts.absent} absent`)
    if (counts.unmarked) parts.push(`${counts.unmarked} unmarked`)
    return parts.join(' · ')
  }, [counts])

  const isLoading = employeesQ.isLoading || recordsQ.isLoading || leaveQ.isLoading || holidaysQ.isLoading || rulesQ.isLoading
  const isError = employeesQ.isError || recordsQ.isError || leaveQ.isError || holidaysQ.isError || rulesQ.isError

  return (
    <div className="flex flex-col gap-4">
      <PageTitle
        title="Today"
        subtitle={new Date(today).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}
      />

      {isLoading && <div className="text-accent"><Spinner /></div>}
      {isError && <Banner tone="error">Could not load today's status.</Banner>}

      {resolved && (
        <>
          <Card>
            <p className="text-sm font-semibold text-ink">{summary || 'No employees yet.'}</p>
          </Card>

          <Card>
            <ul className="divide-y divide-ceramic">
              {resolved.map(({ employee, day }) => (
                <li key={employee.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold">{employee.name}</p>
                    {day.checkInTime && (
                      <p className="text-xs text-ink-soft">Checked in {formatTime(day.checkInTime)}</p>
                    )}
                  </div>
                  <span className="flex items-center gap-1.5">
                    {day.late && <LateBadge />}
                    {day.workedOnOffDay && <OffDayWorkedBadge />}
                    <StatusBadge status={day.status} />
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  )
}
