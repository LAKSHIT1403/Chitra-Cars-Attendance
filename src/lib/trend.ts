// Quarterly trend: compare the latest month's percentage against the previous one.
// Simple by design (CLAUDE.md: "nothing fancier"). A small band around zero counts
// as "stable" so ordinary noise doesn't read as movement.

export type Trend = 'improving' | 'stable' | 'slipping'

const STABLE_BAND = 2 // percentage points

/**
 * @param percentages monthly percentages in chronological order (oldest → newest),
 *   nulls allowed for months with no working days. Uses the last two defined values.
 */
export function trend(percentages: Array<number | null>): Trend {
  const defined = percentages.filter((p): p is number => p !== null)
  if (defined.length < 2) return 'stable'
  const latest = defined[defined.length - 1]
  const prior = defined[defined.length - 2]
  const delta = latest - prior
  if (delta > STABLE_BAND) return 'improving'
  if (delta < -STABLE_BAND) return 'slipping'
  return 'stable'
}

export function trendLabel(t: Trend): string {
  switch (t) {
    case 'improving': return 'Improving'
    case 'stable': return 'Stable'
    case 'slipping': return 'Slipping'
  }
}
