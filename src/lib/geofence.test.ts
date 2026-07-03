import { describe, it, expect } from 'vitest'
import { haversineMeters, withinGeofence } from './geofence'

describe('geofence', () => {
  const showroom = { lat: 28.6139, lng: 77.209 } // New Delhi-ish

  it('distance is ~0 at the same point', () => {
    expect(haversineMeters(showroom, showroom)).toBeCloseTo(0, 5)
  })

  it('roughly 111km per degree of latitude', () => {
    const oneDegNorth = { lat: showroom.lat + 1, lng: showroom.lng }
    const d = haversineMeters(showroom, oneDegNorth)
    expect(d).toBeGreaterThan(110000)
    expect(d).toBeLessThan(112000)
  })

  it('withinGeofence respects the radius', () => {
    // ~100m north (0.0009 deg latitude ≈ 100m)
    const near = { lat: showroom.lat + 0.0009, lng: showroom.lng }
    expect(withinGeofence(near, showroom, 150)).toBe(true)
    expect(withinGeofence(near, showroom, 50)).toBe(false)
  })
})
