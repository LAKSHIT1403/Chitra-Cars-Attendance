import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listEmployees } from '../../data/employees'
import { listAllWeeklyOffRules } from '../../data/weeklyOffs'
import { qk } from '../../data/queryKeys'
import { todayIso } from '../../lib/dates'
import { effectiveOffDays } from '../../lib/weeklyOff'
import type { WeeklyOffRule } from '../../types/domain'
import { Banner, Card, PageTitle, Skeleton } from '../../components/ui'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Who is off on which day (per each employee's currently-effective rule). Helps
 *  avoid too many staff off the same day — weekends are peak selling days. */
export function CoverageGrid() {
  const employeesQ = useQuery({ queryKey: qk.employees, queryFn: () => listEmployees(false) })
  const rulesQ = useQuery({ queryKey: qk.allWeeklyOffs, queryFn: listAllWeeklyOffRules })
  const today = todayIso()

  const offByDay = useMemo(() => {
    const byDay: string[][] = [[], [], [], [], [], [], []]
    if (!employeesQ.data || !rulesQ.data) return byDay
    const rulesByEmp = new Map<string, WeeklyOffRule[]>()
    for (const r of rulesQ.data) {
      const arr = rulesByEmp.get(r.employeeId) ?? []
      arr.push(r)
      rulesByEmp.set(r.employeeId, arr)
    }
    for (const emp of employeesQ.data) {
      for (const day of effectiveOffDays(rulesByEmp.get(emp.id) ?? [], today)) {
        byDay[day].push(emp.name)
      }
    }
    return byDay
  }, [employeesQ.data, rulesQ.data, today])

  const isLoading = employeesQ.isLoading || rulesQ.isLoading

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Coverage" subtitle="Who is off on each weekday (current rules)" />
      {isLoading && <Skeleton className="h-40 w-full" />}
      {(employeesQ.isError || rulesQ.isError) && <Banner tone="error">Could not load coverage.</Banner>}
      {!isLoading && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {DAYS.map((label, day) => (
            <Card key={label} className="min-h-28">
              <p className="mb-2 text-sm font-semibold text-brand">{label}</p>
              {offByDay[day].length === 0 ? (
                <p className="text-xs text-ink-soft">Everyone working</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {offByDay[day].map((name) => (
                    <li key={name} className="badge badge-off w-full justify-start">{name}</li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
