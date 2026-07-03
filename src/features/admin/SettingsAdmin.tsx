import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSettings, updateSettings, type SettingsPatch } from '../../data/settings'
import { listLeaveTypes, upsertLeaveType } from '../../data/leave'
import { qk } from '../../data/queryKeys'
import { getBrowserPosition } from '../checkin/geolocation'
import type { Settings } from '../../types/domain'
import { Banner, Button, Card, Field, Input, PageTitle, Skeleton } from '../../components/ui'

function numOrNull(v: string): number | null {
  if (v.trim() === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function SettingsForm({ initial }: { initial: Settings }) {
  const queryClient = useQueryClient()
  const [workdayStart, setWorkdayStart] = useState(initial.workdayStart.slice(0, 5))
  const [graceMinutes, setGraceMinutes] = useState(String(initial.graceMinutes))
  const [lat, setLat] = useState(initial.geofenceLat?.toString() ?? '')
  const [lng, setLng] = useState(initial.geofenceLng?.toString() ?? '')
  const [radius, setRadius] = useState(initial.geofenceRadiusM?.toString() ?? '')
  const [rotation, setRotation] = useState(String(initial.qrRotationMinutes))
  const [timezone, setTimezone] = useState(initial.timezone)
  const [leaveNotice, setLeaveNotice] = useState(String(initial.leaveNoticeDays))
  const [locError, setLocError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: (patch: SettingsPatch) => updateSettings(patch),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: qk.settings }),
  })

  async function fillFromCurrentLocation() {
    setLocError(null)
    try {
      const pos = await getBrowserPosition()
      setLat(pos.lat.toFixed(6))
      setLng(pos.lng.toFixed(6))
    } catch (err) {
      setLocError(err instanceof Error ? err.message : 'Could not read location')
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    save.mutate({
      workdayStart,
      graceMinutes: Number(graceMinutes) || 0,
      geofenceLat: numOrNull(lat),
      geofenceLng: numOrNull(lng),
      geofenceRadiusM: numOrNull(radius),
      qrRotationMinutes: Number(rotation) || 5,
      timezone: timezone.trim() || 'Asia/Kolkata',
      leaveNoticeDays: Math.max(0, Number(leaveNotice) || 0),
    })
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Workday start" htmlFor="ws"><Input id="ws" type="time" value={workdayStart} onChange={(e) => setWorkdayStart(e.target.value)} /></Field>
        <Field label="Grace minutes" htmlFor="gm"><Input id="gm" type="number" min={0} value={graceMinutes} onChange={(e) => setGraceMinutes(e.target.value)} /></Field>
      </div>

      <div className="border-t border-ceramic pt-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold">Geofence</p>
          <Button type="button" variant="outline" onClick={() => void fillFromCurrentLocation()}>Use my location</Button>
        </div>
        {locError && <Banner tone="error">{locError}</Banner>}
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          <Field label="Latitude" htmlFor="lat"><Input id="lat" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="28.6139" /></Field>
          <Field label="Longitude" htmlFor="lng"><Input id="lng" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="77.2090" /></Field>
          <Field label="Radius (m)" htmlFor="rad"><Input id="rad" type="number" min={1} value={radius} onChange={(e) => setRadius(e.target.value)} placeholder="150" /></Field>
        </div>
      </div>

      <div className="grid gap-3 border-t border-ceramic pt-4 sm:grid-cols-2">
        <Field label="QR rotation (minutes)" htmlFor="rot"><Input id="rot" type="number" min={1} value={rotation} onChange={(e) => setRotation(e.target.value)} /></Field>
        <Field label="Timezone (IANA)" htmlFor="tz" hint="Used for check-in date & late calc"><Input id="tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="Asia/Kolkata" /></Field>
        <Field label="Leave notice (days)" htmlFor="ln" hint="Leave must be requested this many days ahead"><Input id="ln" type="number" min={0} value={leaveNotice} onChange={(e) => setLeaveNotice(e.target.value)} /></Field>
      </div>

      {save.isError && <Banner tone="error">{(save.error as Error).message}</Banner>}
      {save.isSuccess && <Banner tone="success">Settings saved.</Banner>}
      <div><Button type="submit" loading={save.isPending}>Save settings</Button></div>
    </form>
  )
}

function LeaveQuotas() {
  const queryClient = useQueryClient()
  const typesQ = useQuery({ queryKey: qk.leaveTypes, queryFn: listLeaveTypes })
  const save = useMutation({
    mutationFn: ({ name, quota }: { name: string; quota: number }) => upsertLeaveType(name, quota),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: qk.leaveTypes }),
  })

  if (typesQ.isLoading) return <Skeleton className="h-24 w-full" />
  return (
    <ul className="flex flex-col gap-2">
      {typesQ.data?.map((t) => (
        <li key={t.id} className="flex items-center justify-between gap-3">
          <span className="font-semibold">{t.name}</span>
          <span className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              defaultValue={t.annualQuota}
              className="w-24"
              onBlur={(e) => {
                const quota = Number(e.target.value)
                if (Number.isFinite(quota) && quota !== t.annualQuota) save.mutate({ name: t.name, quota })
              }}
            />
            <span className="text-xs text-ink-soft">/ year</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export function SettingsAdmin() {
  const settingsQ = useQuery({ queryKey: qk.settings, queryFn: getSettings })

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Settings" subtitle="Geofence, timings and leave quotas" />
      <Card>
        <h2 className="mb-3 text-base font-semibold">Attendance settings</h2>
        {settingsQ.isLoading && <Skeleton className="h-56 w-full" />}
        {settingsQ.isError && <Banner tone="error">Could not load settings.</Banner>}
        {settingsQ.data && <SettingsForm initial={settingsQ.data} />}
      </Card>
      <Card>
        <h2 className="mb-3 text-base font-semibold">Leave quotas</h2>
        <p className="mb-3 text-xs text-ink-soft">Changing a quota affects newly-seeded balances; existing balances are unchanged.</p>
        <LeaveQuotas />
      </Card>
    </div>
  )
}
