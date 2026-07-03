import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { checkInQr } from '../../data/attendance'
import { Banner, Card, Spinner } from '../../components/ui'

/**
 * Landing target for the showroom QR code: /checkin?token=XXXX. The token is
 * validated server-side (rotates, so a photo from home fails). RequireAuth wraps
 * this route, so the employee is already signed in when they arrive.
 */
export function CheckinQr() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const queryClient = useQueryClient()
  const attempted = useRef(false)

  const checkIn = useMutation({
    mutationFn: () => checkInQr(token),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['records'] })
      void queryClient.invalidateQueries({ queryKey: ['record'] })
    },
  })

  useEffect(() => {
    if (!attempted.current && token) {
      attempted.current = true
      checkIn.mutate()
    }
  }, [token, checkIn])

  return (
    <div className="mx-auto max-w-sm">
      <Card className="flex flex-col items-center gap-4 text-center">
        <h1 className="text-xl font-semibold text-brand">QR check-in</h1>

        {!token && <Banner tone="error">Missing QR token. Scan the live code at the showroom.</Banner>}
        {token && checkIn.isPending && (
          <div className="flex items-center gap-2 text-ink-soft"><Spinner /> Checking you in…</div>
        )}
        {checkIn.isSuccess && (
          <Banner tone="success">
            You're checked in{checkIn.data.late ? ' (marked late)' : ''}. Have a great day!
          </Banner>
        )}
        {checkIn.isError && <Banner tone="error">{(checkIn.error as Error).message}</Banner>}

        <Link to="/" className="btn btn-outline">Go to home</Link>
      </Card>
    </div>
  )
}
