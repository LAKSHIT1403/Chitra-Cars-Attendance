import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addWeeklyOffRule, listWeeklyOffRules } from '../../data/weeklyOffs'
import { qk } from '../../data/queryKeys'
import { todayIso } from '../../lib/dates'
import { Banner, Button, Field, Input, Skeleton } from '../../components/ui'

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function daysList(days: number[]): string {
  if (days.length === 0) return 'None'
  return days.slice().sort((a, b) => a - b).map((d) => DAY_LABELS[d]).join(', ')
}

export function WeeklyOffEditor({ employeeId }: { employeeId: string }) {
  const queryClient = useQueryClient()
  const rulesQuery = useQuery({
    queryKey: qk.weeklyOffs(employeeId),
    queryFn: () => listWeeklyOffRules(employeeId),
  })

  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [effectiveFrom, setEffectiveFrom] = useState(todayIso())
  const [error, setError] = useState<string | null>(null)

  const addMutation = useMutation({
    mutationFn: () =>
      addWeeklyOffRule(employeeId, Array.from(selected).sort((a, b) => a - b), effectiveFrom),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.weeklyOffs(employeeId) })
      void queryClient.invalidateQueries({ queryKey: qk.allWeeklyOffs })
      setSelected(new Set())
      setError(null)
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not save the rule'),
  })

  function toggle(day: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(day)) next.delete(day)
      else next.add(day)
      return next
    })
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    addMutation.mutate()
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-ink-soft">Weekly-off history</h3>
        {rulesQuery.isLoading && <Skeleton className="h-16 w-full" />}
        {rulesQuery.data && (
          <ul className="flex flex-col gap-1 text-sm">
            {rulesQuery.data.map((r) => (
              <li key={r.id} className="flex justify-between rounded-lg bg-neutral-cool px-3 py-2">
                <span>{daysList(r.daysOfWeek)}</span>
                <span className="text-ink-soft">from {r.effectiveFrom}</span>
              </li>
            ))}
            {rulesQuery.data.length === 0 && <li className="text-ink-soft">No weekly off set — counts every day as working.</li>}
          </ul>
        )}
      </div>

      <form className="flex flex-col gap-3 border-t border-ceramic pt-4" onSubmit={onSubmit}>
        <p className="text-sm font-semibold">Set new weekly off (applies forward only)</p>
        <div className="flex flex-wrap gap-2">
          {DAY_LABELS.map((label, day) => {
            const on = selected.has(day)
            return (
              <button
                type="button"
                key={label}
                onClick={() => toggle(day)}
                className={`rounded-pill border px-3 py-1.5 text-sm font-semibold transition ${
                  on ? 'border-accent bg-accent text-white' : 'border-[#d6dbde] text-ink-soft'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
        <Field label="Effective from" htmlFor="eff">
          <Input id="eff" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
        </Field>
        {error && <Banner tone="error">{error}</Banner>}
        <div>
          <Button type="submit" loading={addMutation.isPending}>Save weekly off</Button>
        </div>
      </form>
    </div>
  )
}
