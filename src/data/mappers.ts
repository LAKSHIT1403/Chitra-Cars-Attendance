// Row (snake_case) → domain (camelCase) mappers. The DB is the source of truth for
// shape; the rest of the app only sees these domain types.

import type { Database } from '../types/database.types'
import type {
  Announcement, AttendanceRecord, AuditEntry, Employee, Holiday, LeaveBalance, LeaveRequest,
  LeaveType, SalesEntry, Settings, WeeklyOffRule,
} from '../types/domain'

type Tables = Database['public']['Tables']

export const toEmployee = (r: Tables['employees']['Row']): Employee => ({
  id: r.id,
  authUserId: r.auth_user_id,
  name: r.name,
  phone: r.phone,
  role: r.role,
  joinDate: r.join_date,
  active: r.active,
})

export const toWeeklyOffRule = (r: Tables['weekly_off_rules']['Row']): WeeklyOffRule => ({
  id: r.id,
  employeeId: r.employee_id,
  daysOfWeek: r.days_of_week,
  effectiveFrom: r.effective_from,
})

export const toAttendanceRecord = (r: Tables['attendance_records']['Row']): AttendanceRecord => ({
  id: r.id,
  employeeId: r.employee_id,
  date: r.date,
  status: r.status,
  checkInTime: r.check_in_time,
  checkOutTime: r.check_out_time,
  breakStart: r.break_start,
  breakEnd: r.break_end,
  late: r.late,
  workedOnOffDay: r.worked_on_off_day,
  source: r.source,
  checkInLat: r.check_in_lat,
  checkInLng: r.check_in_lng,
  markedBy: r.marked_by,
  note: r.note,
})

export const toLeaveType = (r: Tables['leave_types']['Row']): LeaveType => ({
  id: r.id,
  name: r.name,
  annualQuota: r.annual_quota,
})

export const toLeaveBalance = (r: Tables['leave_balances']['Row']): LeaveBalance => ({
  employeeId: r.employee_id,
  leaveTypeId: r.leave_type_id,
  year: r.year,
  remaining: r.remaining,
})

export const toLeaveRequest = (r: Tables['leave_requests']['Row']): LeaveRequest => ({
  id: r.id,
  employeeId: r.employee_id,
  leaveTypeId: r.leave_type_id,
  startDate: r.start_date,
  endDate: r.end_date,
  reason: r.reason,
  status: r.status,
  decidedBy: r.decided_by,
  decisionNote: r.decision_note,
  createdAt: r.created_at,
})

export const toHoliday = (r: Tables['holidays']['Row']): Holiday => ({
  id: r.id,
  date: r.date,
  name: r.name,
})

export const toSettings = (r: Tables['settings']['Row']): Settings => ({
  workdayStart: r.workday_start,
  graceMinutes: r.grace_minutes,
  geofenceLat: r.geofence_lat,
  geofenceLng: r.geofence_lng,
  geofenceRadiusM: r.geofence_radius_m,
  qrRotationMinutes: r.qr_rotation_minutes,
  timezone: r.timezone,
  leaveNoticeDays: r.leave_notice_days,
})

export const toAnnouncement = (r: Tables['announcements']['Row']): Announcement => ({
  id: r.id,
  title: r.title,
  body: r.body,
  pinned: r.pinned,
  createdBy: r.created_by,
  createdAt: r.created_at,
})

export const toSalesEntry = (r: Tables['sales_entries']['Row']): SalesEntry => ({
  id: r.id,
  employeeId: r.employee_id,
  saleDate: r.sale_date,
  vehicleModel: r.vehicle_model,
  customerName: r.customer_name,
  amount: r.amount,
  createdAt: r.created_at,
})

export const toAuditEntry = (r: Tables['audit_log']['Row']): AuditEntry => ({
  id: r.id,
  actorId: r.actor_id,
  action: r.action,
  targetTable: r.target_table,
  targetId: r.target_id,
  oldValue: r.old_value,
  newValue: r.new_value,
  note: r.note,
  createdAt: r.created_at,
})
