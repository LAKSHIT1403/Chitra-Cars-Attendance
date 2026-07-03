// Rotating QR token for the showroom display. Manager-only (enforced inside the
// SECURITY DEFINER function). The value changes every settings.qr_rotation_minutes.

import { supabase } from './supabase'
import { must } from './util'

export async function getCurrentQrToken(): Promise<string> {
  return must(await supabase.rpc('current_qr_token'))
}
