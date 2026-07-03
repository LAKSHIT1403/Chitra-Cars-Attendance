// Thin promise wrapper over the browser Geolocation API with friendly errors.
// Coordinates are only a hint — check_in_geo() re-validates on the server.

export interface Position {
  lat: number
  lng: number
}

export function getBrowserPosition(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('This device has no GPS.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? 'Location permission denied. Enable it to check in on-site.'
              : 'Could not read your location. Try again near a window.',
          ),
        ),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    )
  })
}
