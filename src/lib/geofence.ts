// Client-side geofence pre-check for friendly messaging only. The SERVER is
// authoritative — check_in_geo() re-validates distance in Postgres, so a spoofed
// success here still gets rejected on insert. Mirrors the DB haversine_m().

export interface LatLng {
  lat: number
  lng: number
}

const EARTH_RADIUS_M = 6371000

export function haversineMeters(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(s))
}

export function withinGeofence(point: LatLng, center: LatLng, radiusM: number): boolean {
  return haversineMeters(point, center) <= radiusM
}
