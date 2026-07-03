import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import QRCode from 'qrcode'
import { getCurrentQrToken } from '../../data/qr'
import { qk } from '../../data/queryKeys'
import { Banner, Card, PageTitle, Spinner } from '../../components/ui'

/**
 * Showroom display: renders the rotating QR token as a scannable code that opens
 * /checkin?token=…. Refetches often so the on-screen code is always live; the DB
 * accepts the current and previous rotation window to cover the boundary.
 */
export function QrDisplay() {
  const tokenQ = useQuery({
    queryKey: qk.qrToken,
    queryFn: getCurrentQrToken,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })

  const [dataUrl, setDataUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!tokenQ.data) return
    const url = `${window.location.origin}/checkin?token=${encodeURIComponent(tokenQ.data)}`
    QRCode.toDataURL(url, { width: 320, margin: 1, color: { dark: '#1e3932', light: '#ffffff' } })
      .then(setDataUrl)
      .catch(() => setDataUrl(null))
  }, [tokenQ.data])

  return (
    <div className="mx-auto max-w-md">
      <PageTitle title="Check-in QR" subtitle="Display this at the showroom entrance" />
      <Card className="flex flex-col items-center gap-4">
        {tokenQ.isLoading && <Spinner />}
        {tokenQ.isError && <Banner tone="error">Could not load the QR code.</Banner>}
        {dataUrl && (
          <img src={dataUrl} alt="Check-in QR code" className="rounded-card" width={320} height={320} />
        )}
        <p className="text-center text-xs text-ink-soft">
          The code rotates automatically. Employees scan it with their phone camera to
          check in — a photo taken earlier won't work.
        </p>
      </Card>
    </div>
  )
}
