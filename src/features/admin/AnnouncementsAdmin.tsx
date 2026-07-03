import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/auth-context'
import { listAnnouncements, createAnnouncement, deleteAnnouncement } from '../../data/announcements'
import { qk } from '../../data/queryKeys'
import { Banner, Button, Card, Field, Input, PageTitle, Skeleton } from '../../components/ui'

export function AnnouncementsAdmin() {
  const { employee } = useAuth()
  const queryClient = useQueryClient()
  const listQ = useQuery({ queryKey: qk.announcements, queryFn: listAnnouncements })

  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [pinned, setPinned] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: qk.announcements })

  const create = useMutation({
    mutationFn: () =>
      createAnnouncement({ title: title.trim(), body: body.trim(), pinned, createdBy: employee!.id }),
    onSuccess: () => {
      invalidate()
      setTitle('')
      setBody('')
      setPinned(false)
      setError(null)
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not post'),
  })

  const remove = useMutation({ mutationFn: (id: string) => deleteAnnouncement(id), onSuccess: invalidate })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim() || !body.trim()) {
      setError('Title and body are required.')
      return
    }
    create.mutate()
  }

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Announcements" subtitle="Post notices for the whole team" />

      <Card>
        <h2 className="mb-3 text-base font-semibold">New announcement</h2>
        <form className="flex flex-col gap-3" onSubmit={onSubmit}>
          <Field label="Title" htmlFor="title">
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New Nexon stock arrived" />
          </Field>
          <Field label="Message" htmlFor="body">
            <textarea
              id="body"
              className="input min-h-24"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Details for the team…"
            />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            Pin to top
          </label>
          {error && <Banner tone="error">{error}</Banner>}
          {create.isSuccess && <Banner tone="success">Posted.</Banner>}
          <div><Button type="submit" loading={create.isPending}>Post announcement</Button></div>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold">Posted</h2>
        {listQ.isLoading && <Skeleton className="h-24 w-full" />}
        {listQ.data && (
          <ul className="divide-y divide-ceramic">
            {listQ.data.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{a.pinned && '📌 '}{a.title}</p>
                  <p className="text-xs text-ink-soft">{a.body}</p>
                </div>
                <Button variant="danger" onClick={() => remove.mutate(a.id)} loading={remove.isPending}>
                  Delete
                </Button>
              </li>
            ))}
            {listQ.data.length === 0 && <li className="py-2 text-sm text-ink-soft">Nothing posted yet.</li>}
          </ul>
        )}
      </Card>
    </div>
  )
}
