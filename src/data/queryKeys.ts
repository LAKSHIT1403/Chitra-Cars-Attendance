// Central React Query keys so reads and their invalidations always match.

export const qk = {
  employees: ['employees'] as const,
  employee: (id: string) => ['employee', id] as const,
  weeklyOffs: (employeeId: string) => ['weeklyOffs', employeeId] as const,
  allWeeklyOffs: ['weeklyOffs', 'all'] as const,
  settings: ['settings'] as const,
  qrToken: ['qrToken'] as const,
  recordForDate: (employeeId: string, date: string) => ['record', employeeId, date] as const,
  recordsForDate: (date: string) => ['records', 'date', date] as const,
  recordsInRange: (employeeId: string, start: string, end: string) =>
    ['records', employeeId, start, end] as const,
  allRecordsInRange: (start: string, end: string) => ['records', 'all', start, end] as const,
  holidays: ['holidays'] as const,
  holidaysInRange: (start: string, end: string) => ['holidays', start, end] as const,
  leaveTypes: ['leaveTypes'] as const,
  balances: (employeeId: string, year: number) => ['balances', employeeId, year] as const,
  myLeave: (employeeId: string) => ['leave', 'mine', employeeId] as const,
  pendingLeave: ['leave', 'pending'] as const,
  approvedLeaveRange: (employeeId: string, start: string, end: string) =>
    ['leave', 'approved', employeeId, start, end] as const,
  allApprovedLeaveRange: (start: string, end: string) =>
    ['leave', 'approved', 'all', start, end] as const,
  audit: ['audit'] as const,
  announcements: ['announcements'] as const,
  mySales: (employeeId: string) => ['sales', 'mine', employeeId] as const,
  leaderboard: (year: number, month: number) => ['sales', 'leaderboard', year, month] as const,
}
