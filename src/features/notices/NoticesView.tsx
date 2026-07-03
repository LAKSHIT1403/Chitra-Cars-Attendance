import { useQuery } from '@tanstack/react-query'
import { listAnnouncements } from '../../data/announcements'
import { qk } from '../../data/queryKeys'
import { Card, EmptyState, PageTitle, Skeleton } from '../../components/ui'

export function NoticesView() {
  const q = useQuery({ queryKey: qk.announcements, queryFn: listAnnouncements })

  return (
    <div className="flex flex-col gap-5">
      <PageTitle title="Notices" subtitle="Announcements from the dealership" />
      {q.isLoading && <Skeleton className="h-32 w-full" />}
      {q.data && q.data.length === 0 && <EmptyState>No notices right now.</EmptyState>}
      {q.data && q.data.length > 0 && (
        <div className="flex flex-col gap-3">
          {q.data.map((a) => (
            <Card key={a.id}>
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold text-ink">
                  {a.pinned && <span className="mr-1">📌</span>}
                  {a.title}
                </h2>
                <span className="whitespace-nowrap text-xs text-ink-soft">
                  {new Date(a.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">{a.body}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
