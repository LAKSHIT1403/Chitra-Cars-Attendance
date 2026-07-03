// Monthly attendance percentage. Salary-critical — keep it dead simple and tested.
// % = present days ÷ working days. Approved leave, holidays and weekly offs are
// already excluded from `workingDays` (see calendar.ts). Divide-by-zero → null
// (e.g. a month that is entirely offs/holidays has no defined percentage).

export function percentage(present: number, workingDays: number): number | null {
  if (workingDays <= 0) return null
  return Math.round((present / workingDays) * 100)
}

/** Display helper: "92%" or "—" when undefined. */
export function formatPercentage(value: number | null): string {
  return value === null ? '—' : `${value}%`
}
