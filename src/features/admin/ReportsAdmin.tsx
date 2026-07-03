import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listEmployees } from '../../data/employees'
import { listAllWeeklyOffRules } from '../../data/weeklyOffs'
import { listHolidaysInRange } from '../../data/holidays'
import { listAllApprovedLeaveInRange } from '../../data/leave'
import { listAllRecordsInRange } from '../../data/attendance'
import { qk } from '../../data/queryKeys'
import { dateRange, monthBounds, parseIso, todayIso, type IsoDate } from '../../lib/dates'
import { monthlyStats, type MonthlyStats } from '../../lib/calendar'
import { formatPercentage } from '../../lib/percentage'
import { toCsv, type CsvRow } from '../../lib/csv'
import type { AttendanceRecord, Employee, WeeklyOffRule } from '../../types/domain'
import { MonthPager } from '../records/MonthPager'
import { Banner, Button, Card, PageTitle, Skeleton } from '../../components/ui'

interface Row {
  employee: Employee
  stats: MonthlyStats
}

function useMonthlyReport(year: number, month: number): { isLoading: boolean; isError: boolean; rows: Row[] } {
  const { start, end } = monthBounds(year, month)
  const employeesQ = useQuery({ queryKey: qk.employees, queryFn: () => listEmployees(true) })
  const rulesQ = useQuery({ queryKey: qk.allWeeklyOffs, queryFn: listAllWeeklyOffRules })
  const holidaysQ = useQuery({ queryKey: qk.holidaysInRange(start, end), queryFn: () => listHolidaysInRange(start, end) })
  const leaveQ = useQuery({ queryKey: qk.allApprovedLeaveRange(start, end), queryFn: () => listAllApprovedLeaveInRange(start, end) })
  const recordsQ = useQuery({ queryKey: qk.allRecordsInRange(start, end), queryFn: () => listAllRecordsInRange(start, end) })

  const isLoading = employeesQ.isLoading || rulesQ.isLoading || holidaysQ.isLoading || leaveQ.isLoading || recordsQ.isLoading
  const isError = employeesQ.isError || rulesQ.isError || holidaysQ.isError || leaveQ.isError || recordsQ.isError

  const rows = useMemo<Row[]>(() => {
    if (!employeesQ.data || !rulesQ.data || !holidaysQ.data || !leaveQ.data || !recordsQ.data) return []

    const holidayDates = new Set(holidaysQ.data.map((h) => h.date))
    const today = todayIso()
    const asOf = today >= start && today <= end ? today : end

    const rulesByEmp = new Map<string, WeeklyOffRule[]>()
    for (const r of rulesQ.data) {
      const arr = rulesByEmp.get(r.employeeId) ?? []
      arr.push(r)
      rulesByEmp.set(r.employeeId, arr)
    }
    const recordsByEmp = new Map<string, Map<IsoDate, AttendanceRecord>>()
    for (const rec of recordsQ.data) {
      const m = recordsByEmp.get(rec.employeeId) ?? new Map()
      m.set(rec.date, rec)
      recordsByEmp.set(rec.employeeId, m)
    }
    const leaveByEmp = new Map<string, Set<IsoDate>>()
    for (const req of leaveQ.data) {
      const set = leaveByEmp.get(req.employeeId) ?? new Set<IsoDate>()
      for (const d of dateRange(req.startDate, req.endDate)) if (d >= start && d <= end) set.add(d)
      leaveByEmp.set(req.employeeId, set)
    }

    return employeesQ.data.map((employee) => ({
      employee,
      stats: monthlyStats({
        year, month,
        offRules: rulesByEmp.get(employee.id) ?? [],
        holidayDates,
        approvedLeaveDates: leaveByEmp.get(employee.id) ?? new Set(),
        recordsByDate: recordsByEmp.get(employee.id) ?? new Map(),
        asOf,
      }),
    }))
  }, [employeesQ.data, rulesQ.data, holidaysQ.data, leaveQ.data, recordsQ.data, year, month, start, end])

  return { isLoading, isError, rows }
}

const HEADERS = ['Employee', 'Present', 'Absent', 'Leave', 'Late', 'Off', 'Holiday', 'Worked off-day', 'Working days', 'Percentage']

export function ReportsAdmin() {
  const now = parseIso(todayIso())
  const [{ year, month }, setMonth] = useState({ year: now.year, month: now.month })
  const { isLoading, isError, rows } = useMonthlyReport(year, month)

  function downloadCsv() {
    const body: CsvRow[] = rows.map((r) => [
      r.employee.name, r.stats.present, r.stats.absent, r.stats.leave, r.stats.late,
      r.stats.off, r.stats.holiday, r.stats.workedOnOffDay, r.stats.workingDays,
      r.stats.percentage === null ? '' : r.stats.percentage,
    ])
    const csv = toCsv([HEADERS, ...body])
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `chitra-attendance-${year}-${String(month).padStart(2, '0')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-5">
      <PageTitle
        title="Monthly report"
        subtitle="Per-employee summary — the payroll bridge"
        action={<Button onClick={downloadCsv} disabled={rows.length === 0}>Download CSV</Button>}
      />
      <Card className="flex flex-col gap-4">
        <MonthPager year={year} month={month} onChange={setMonth} />
        {isLoading && <Skeleton className="h-40 w-full" />}
        {isError && <Banner tone="error">Could not build the report.</Banner>}
        {!isLoading && rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ceramic text-left text-xs text-ink-soft">
                  <th className="py-2 pr-3">Employee</th>
                  <th className="px-2">Present</th>
                  <th className="px-2">Absent</th>
                  <th className="px-2">Leave</th>
                  <th className="px-2">Late</th>
                  <th className="px-2">Off</th>
                  <th className="px-2">Hol.</th>
                  <th className="px-2">Work days</th>
                  <th className="px-2 text-right">%</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.employee.id} className="border-b border-ceramic/60">
                    <td className="py-2 pr-3 font-semibold">{r.employee.name}</td>
                    <td className="px-2">{r.stats.present}</td>
                    <td className="px-2">{r.stats.absent}</td>
                    <td className="px-2">{r.stats.leave}</td>
                    <td className="px-2">{r.stats.late}</td>
                    <td className="px-2">{r.stats.off}</td>
                    <td className="px-2">{r.stats.holiday}</td>
                    <td className="px-2">{r.stats.workingDays}</td>
                    <td className="px-2 text-right font-semibold text-brand">{formatPercentage(r.stats.percentage)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!isLoading && rows.length === 0 && <p className="text-sm text-ink-soft">No employees to report.</p>}
      </Card>
    </div>
  )
}
