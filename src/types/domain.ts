// App-facing domain types (camelCase). The database is snake_case; repositories in
// src/data/ map between the two. UI and src/lib only ever see these shapes.

export type Role = 'employee' | 'manager'

/** Statuses actually stored on an attendance row. */
export type StoredAttendanceStatus = 'present' | 'absent' | 'leave'

export type AttendanceSource = 'qr' | 'geo' | 'manager'

export type LeaveStatus = 'pending' | 'approved' | 'declined'

/**
 * The single resolved status for one employee on one day (Today view + calc).
 * Precedence: holiday > leave > off > present/absent > unmarked.
 */
export type DayStatus =
  | 'present'
  | 'absent'
  | 'leave'
  | 'off'
  | 'holiday'
  | 'unmarked'

export interface Employee {
  id: string
  authUserId: string
  name: string
  phone: string | null
  role: Role
  joinDate: string // YYYY-MM-DD
  active: boolean
}

export interface WeeklyOffRule {
  id: string
  employeeId: string
  daysOfWeek: number[] // 0=Sun .. 6=Sat (matches Postgres extract(dow))
  effectiveFrom: string // YYYY-MM-DD
}

export interface AttendanceRecord {
  id: string
  employeeId: string
  date: string // YYYY-MM-DD
  status: StoredAttendanceStatus
  checkInTime: string | null // ISO timestamp
  checkOutTime: string | null // ISO timestamp — set by check_out RPC
  breakStart: string | null // ISO timestamp — lunch out
  breakEnd: string | null // ISO timestamp — lunch in
  late: boolean
  workedOnOffDay: boolean
  source: AttendanceSource
  checkInLat: number | null
  checkInLng: number | null
  markedBy: string | null
  note: string | null
}

export interface LeaveType {
  id: string
  name: string
  annualQuota: number
}

export interface LeaveBalance {
  employeeId: string
  leaveTypeId: string
  year: number
  remaining: number
}

export interface LeaveRequest {
  id: string
  employeeId: string
  leaveTypeId: string
  startDate: string
  endDate: string
  reason: string | null
  status: LeaveStatus
  decidedBy: string | null
  decisionNote: string | null
  createdAt: string
}

export interface Holiday {
  id: string
  date: string
  name: string
}

export interface Settings {
  workdayStart: string // HH:MM[:SS]
  graceMinutes: number
  geofenceLat: number | null
  geofenceLng: number | null
  geofenceRadiusM: number | null
  qrRotationMinutes: number
  timezone: string // IANA tz, e.g. 'Asia/Kolkata' — used for check-in date/late
  leaveNoticeDays: number // leave must be requested at least this many days ahead
}

export interface Announcement {
  id: string
  title: string
  body: string
  pinned: boolean
  createdBy: string | null
  createdAt: string
}

export interface SalesEntry {
  id: string
  employeeId: string
  saleDate: string // YYYY-MM-DD
  vehicleModel: string
  customerName: string | null
  amount: number | null
  createdAt: string
}

/** One row of the monthly sales leaderboard (from the sales_leaderboard RPC). */
export interface LeaderboardRow {
  employeeId: string
  name: string
  salesCount: number
  totalAmount: number
  rank: number
}

export interface AuditEntry {
  id: string
  actorId: string | null
  action: string
  targetTable: string
  targetId: string | null
  oldValue: unknown
  newValue: unknown
  note: string | null
  createdAt: string
}
