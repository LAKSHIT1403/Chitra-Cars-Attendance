// The singleton settings row (workday start, grace, geofence, QR rotation).
// Everyone reads (check-in needs it); managers write (RLS enforced).

import { supabase } from './supabase'
import { must } from './util'
import { toSettings } from './mappers'
import type { Settings } from '../types/domain'

export async function getSettings(): Promise<Settings> {
  const row = must(await supabase.from('settings').select('*').eq('id', true).single())
  return toSettings(row)
}

export interface SettingsPatch {
  workdayStart?: string
  graceMinutes?: number
  geofenceLat?: number | null
  geofenceLng?: number | null
  geofenceRadiusM?: number | null
  qrRotationMinutes?: number
  timezone?: string
  leaveNoticeDays?: number
}

export async function updateSettings(patch: SettingsPatch): Promise<Settings> {
  const row = must(
    await supabase
      .from('settings')
      .update({
        ...(patch.workdayStart !== undefined ? { workday_start: patch.workdayStart } : {}),
        ...(patch.graceMinutes !== undefined ? { grace_minutes: patch.graceMinutes } : {}),
        ...(patch.geofenceLat !== undefined ? { geofence_lat: patch.geofenceLat } : {}),
        ...(patch.geofenceLng !== undefined ? { geofence_lng: patch.geofenceLng } : {}),
        ...(patch.geofenceRadiusM !== undefined ? { geofence_radius_m: patch.geofenceRadiusM } : {}),
        ...(patch.qrRotationMinutes !== undefined ? { qr_rotation_minutes: patch.qrRotationMinutes } : {}),
        ...(patch.timezone !== undefined ? { timezone: patch.timezone } : {}),
        ...(patch.leaveNoticeDays !== undefined ? { leave_notice_days: patch.leaveNoticeDays } : {}),
      })
      .eq('id', true)
      .select('*')
      .single(),
  )
  return toSettings(row)
}
