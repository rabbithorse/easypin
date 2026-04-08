import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import AdminLayout from '@/layouts/AdminLayout'
import LoginPage from '@/pages/auth/LoginPage'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import AlertsPage from '@/pages/dashboard/AlertsPage'
import UserListPage from '@/pages/users/UserListPage'
import CompanyListPage from '@/pages/companies/CompanyListPage'
import JobAuditPage from '@/pages/jobs/JobAuditPage'
import PolicyPage from '@/pages/content/PolicyPage'
import FAQPage from '@/pages/content/FAQPage'
import RecommendPage from '@/pages/content/RecommendPage'
import FundParamsPage from '@/pages/ops/FundParamsPage'
import MessagePushPage from '@/pages/ops/MessagePushPage'
import ContractsPage from '@/pages/ops/ContractsPage'
import TicketsPage from '@/pages/tickets/TicketsPage'
import RolesPage from '@/pages/system/RolesPage'
import DictPage from '@/pages/system/DictPage'
import AuditLogPage from '@/pages/system/AuditLogPage'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <AdminLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="dashboard/alerts" element={<AlertsPage />} />
          <Route path="users" element={<UserListPage />} />
          <Route path="companies" element={<CompanyListPage />} />
          <Route path="tickets" element={<TicketsPage />} />
          <Route path="jobs/audit" element={<JobAuditPage />} />
          <Route path="content/policies" element={<PolicyPage />} />
          <Route path="content/faq" element={<FAQPage />} />
          <Route path="content/recommend" element={<RecommendPage />} />
          <Route path="ops/fund-params" element={<FundParamsPage />} />
          <Route path="ops/messages" element={<MessagePushPage />} />
          <Route path="ops/contracts" element={<ContractsPage />} />
          <Route path="system/roles" element={<RolesPage />} />
          <Route path="system/dict" element={<DictPage />} />
          <Route path="system/audit-logs" element={<AuditLogPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
