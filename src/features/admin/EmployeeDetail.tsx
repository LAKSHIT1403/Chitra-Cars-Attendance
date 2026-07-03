import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getEmployee, setEmployeeActive, updateEmployee } from '../../data/employees'
import { qk } from '../../data/queryKeys'
import { parseIso, todayIso } from '../../lib/dates'
import type { Role } from '../../types/domain'
import { Banner, Button, Card, PageTitle, Select, Skeleton } from '../../components/ui'
import { WeeklyOffEditor } from './WeeklyOffEditor'
import { CorrectDayForm } from './CorrectDayForm'
import { useMonthlyRecord } from '../records/useMonthlyRecord'
import { MonthCalendar, CalendarLegend } from '../records/MonthCalendar'
import { MonthPager } from '../records/MonthPager'
import { StatsSummary } from '../records/StatsSummary'
import { QuarterlyTrend } from '../records/QuarterlyTrend'

export function EmployeeDetail() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const employeeQuery = useQuery({ queryKey: qk.employee(id), queryFn: () => getEmployee(id) })

  const initial = parseIso(todayIso())
  const [{ year, month }, setMonth] = useState({ year: initial.year, month: initial.month })
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const record = useMonthlyRecord(id, year, month)

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: qk.employee(id) })
    void queryClient.invalidateQueries({ queryKey: qk.employees })
  }
  const roleMutation = useMutation({ mutationFn: (role: Role) => updateEmployee(id, { role }), onSuccess: invalidate })
  const activeMutation = useMutation({ mutationFn: (active: boolean) => setEmployeeActive(id, active), onSuccess: invalidate })

  if (employeeQuery.isLoading) return <Skeleton className="h-40 w-full" />
  if (employeeQuery.isError || !employeeQuery.data)
    return <Banner tone="error">Could not load this employee.</Banner>

  const emp = employeeQuery.data

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title={emp.name} subtitle={`Joined ${emp.joinDate}`} />

      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="field-label">Phone</p>
            <p className="text-sm">{emp.phone ?? '—'}</p>
          </div>
          <div>
            <p className="field-label">Role</p>
            <Select value={emp.role} onChange={(e) => roleMutation.mutate(e.target.value as Role)} disabled={roleMutation.isPending}>
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <p className="field-label">Status</p>
            <div className="flex items-center gap-3">
              <span className={emp.active ? 'text-brand' : 'text-ink-soft'}>{emp.active ? 'Active' : 'Inactive'}</span>
              <Button variant={emp.active ? 'outline' : 'primary'} onClick={() => activeMutation.mutate(!emp.active)} loading={activeMutation.isPending}>
                {emp.active ? 'Deactivate' : 'Reactivate'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <QuarterlyTrend employeeId={emp.id} />

      <Card className="flex flex-col gap-4">
        <h2 className="text-base font-semibold">Attendance record</h2>
        <MonthPager year={year} month={month} onChange={(m) => { setMonth(m); setSelectedDate(null) }} />
        {record.isLoading && <Skeleton className="h-40 w-full" />}
        {record.isError && <Banner tone="error">Could not load the record.</Banner>}
        {record.stats && (
          <>
            <StatsSummary stats={record.stats} />
            <p className="text-xs text-ink-soft">Tap a day to correct it. Every correction is logged.</p>
            <MonthCalendar days={record.days} onSelect={setSelectedDate} />
            <CalendarLegend />
            {selectedDate && (
              <CorrectDayForm
                employeeId={emp.id}
                date={selectedDate}
                existing={record.recordsByDate.get(selectedDate) ?? null}
                onDone={() => setSelectedDate(null)}
              />
            )}
          </>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold">Weekly offs</h2>
        <WeeklyOffEditor employeeId={emp.id} />
      </Card>
    </div>
  )
}
