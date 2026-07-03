import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './features/auth/auth-context'
import { LoginScreen } from './features/auth/LoginScreen'
import { RequireAuth, RequireManager } from './components/RouteGuards'
import { AppShell } from './components/AppShell'
import { EmployeeHome } from './features/checkin/EmployeeHome'
import { CheckinQr } from './features/checkin/CheckinQr'
import { QrDisplay } from './features/checkin/QrDisplay'
import { TodayView } from './features/today/TodayView'
import { MyRecord } from './features/records/MyRecord'
import { LeaveRequest } from './features/leave/LeaveRequest'
import { LeaveApprovals } from './features/leave/LeaveApprovals'
import { NoticesView } from './features/notices/NoticesView'
import { SalesView } from './features/sales/SalesView'
import { ProfileView } from './features/profile/ProfileView'
import { AdminHome } from './features/admin/AdminHome'
import { AnnouncementsAdmin } from './features/admin/AnnouncementsAdmin'
import { EmployeesAdmin } from './features/admin/EmployeesAdmin'
import { EmployeeDetail } from './features/admin/EmployeeDetail'
import { HolidaysAdmin } from './features/admin/HolidaysAdmin'
import { CoverageGrid } from './features/admin/CoverageGrid'
import { CorrectionsLog } from './features/admin/CorrectionsLog'
import { SettingsAdmin } from './features/admin/SettingsAdmin'
import { ReportsAdmin } from './features/admin/ReportsAdmin'

/** Sends already-signed-in users away from the login page. */
function LoginRoute() {
  const { status } = useAuth()
  if (status === 'signedIn') return <Navigate to="/" replace />
  return <LoginScreen />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<EmployeeHome />} />
          <Route path="checkin" element={<CheckinQr />} />
          <Route path="record" element={<MyRecord />} />
          <Route path="leave" element={<LeaveRequest />} />
          <Route path="notices" element={<NoticesView />} />
          <Route path="sales" element={<SalesView />} />
          <Route path="profile" element={<ProfileView />} />

          <Route element={<RequireManager />}>
            <Route path="today" element={<TodayView />} />
            <Route path="approvals" element={<LeaveApprovals />} />
            <Route path="announcements" element={<AnnouncementsAdmin />} />
            <Route path="qr" element={<QrDisplay />} />
            <Route path="admin" element={<AdminHome />} />
            <Route path="employees" element={<EmployeesAdmin />} />
            <Route path="employees/:id" element={<EmployeeDetail />} />
            <Route path="holidays" element={<HolidaysAdmin />} />
            <Route path="coverage" element={<CoverageGrid />} />
            <Route path="corrections" element={<CorrectionsLog />} />
            <Route path="settings" element={<SettingsAdmin />} />
            <Route path="reports" element={<ReportsAdmin />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
