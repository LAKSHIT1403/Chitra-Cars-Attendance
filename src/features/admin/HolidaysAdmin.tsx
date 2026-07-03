import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addHoliday, listHolidays, removeHoliday } from '../../data/holidays'
import { qk } from '../../data/queryKeys'
import { todayIso } from '../../lib/dates'
import { Banner, Button, Card, Field, Input, PageTitle, Skeleton } from '../../components/ui'

export function HolidaysAdmin() {
  const queryClient = useQueryClient()
  const holidaysQ = useQuery({ queryKey: qk.holidays, queryFn: listHolidays })

  const [date, setDate] = useState(todayIso())
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['holidays'] })

  const addMutation = useMutation({
    mutationFn: () => addHoliday(date, name.trim()),
    onSuccess: () => {
      void invalidate()
      setName('')
      setError(null)
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not add holiday'),
  })
  const removeMutation = useMutation({
    mutationFn: (id: string) => removeHoliday(id),
    onSuccess: () => void invalidate(),
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    addMutation.mutate()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Holidays" subtitle="Excluded from every employee's working days" />

      <Card>
        <h2 className="mb-3 text-base font-semibold">Add a holiday</h2>
        <form className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end" onSubmit={onSubmit}>
          <Field label="Date" htmlFor="date">
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label="Name" htmlFor="hname">
            <Input id="hname" value={name} onChange={(e) => setName(e.target.value)} placeholder="Diwali" required />
          </Field>
          <Button type="submit" loading={addMutation.isPending}>Add</Button>
          {error && <div className="sm:col-span-3"><Banner tone="error">{error}</Banner></div>}
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold">Holiday list</h2>
        {holidaysQ.isLoading && <Skeleton className="h-24 w-full" />}
        {holidaysQ.data && (
          <ul className="divide-y divide-ceramic">
            {holidaysQ.data.map((h) => (
              <li key={h.id} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-semibold">{h.name}</span>
                  <span className="ml-2 text-sm text-ink-soft">{h.date}</span>
                </div>
                <button
                  className="btn btn-ghost text-sm text-danger"
                  onClick={() => removeMutation.mutate(h.id)}
                  disabled={removeMutation.isPending}
                >
                  Remove
                </button>
              </li>
            ))}
            {holidaysQ.data.length === 0 && <li className="py-2 text-sm text-ink-soft">No holidays yet.</li>}
          </ul>
        )}
      </Card>
    </div>
  )
}
