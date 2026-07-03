import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { correctRecord, managerMark } from '../../data/attendance'
import type { AttendanceRecord, StoredAttendanceStatus } from '../../types/domain'
import { Banner, Button, Field, Input, Select } from '../../components/ui'

/**
 * Manager correction for a single day. A required note is enforced here and the
 * DB trigger writes an audit_log row (old → new, actor, timestamp) — no silent edits.
 */
export function CorrectDayForm({
  employeeId,
  date,
  existing,
  onDone,
}: {
  employeeId: string
  date: string
  existing: AttendanceRecord | null
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<StoredAttendanceStatus>(existing?.status ?? 'present')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: () =>
      existing
        ? correctRecord(existing.id, { status, note: note.trim() })
        : managerMark({ employeeId, date, status, note: note.trim() }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['records'] })
      void queryClient.invalidateQueries({ queryKey: ['record'] })
      void queryClient.invalidateQueries({ queryKey: ['audit'] })
      onDone()
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not save the correction'),
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!note.trim()) {
      setError('A note is required for every correction.')
      return
    }
    setError(null)
    mutation.mutate()
  }

  return (
    <form className="mt-3 flex flex-col gap-3 rounded-lg bg-neutral-cool p-3" onSubmit={onSubmit}>
      <p className="text-sm font-semibold">
        Correct {date} {existing ? '(editing existing record)' : '(new record)'}
      </p>
      <Field label="Status" htmlFor="cstatus">
        <Select id="cstatus" value={status} onChange={(e) => setStatus(e.target.value as StoredAttendanceStatus)}>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="leave">Leave</option>
        </Select>
      </Field>
      <Field label="Note (required)" htmlFor="cnote">
        <Input id="cnote" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. phone dead, marked in person" />
      </Field>
      {error && <Banner tone="error">{error}</Banner>}
      <div className="flex gap-2">
        <Button type="submit" loading={mutation.isPending}>Save correction</Button>
        <Button type="button" variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  )
}
