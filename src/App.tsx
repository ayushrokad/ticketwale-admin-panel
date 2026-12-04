import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import type { PlatformRole } from './types/auth';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { LiveActivityPage } from './pages/LiveActivityPage';
import { AlertsCenterPage } from './pages/AlertsCenterPage';
import { OrganizationsPage } from './pages/OrganizationsPage';
import { EventsPage } from './pages/EventsPage';
import { CustomersPage } from './pages/CustomersPage';
import { BookingsOrdersPage } from './pages/BookingsOrdersPage';
import { TicketsInventoryPage } from './pages/TicketsInventoryPage';
import { FinancialManagementPage } from './pages/FinancialManagementPage';
import { PlatformTeamPage } from './pages/PlatformTeamPage';
import { GateOperationsPage } from './pages/GateOperationsPage';
import { SupportChatsPage } from './pages/SupportChatsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { PlatformAnalyticsPage } from './pages/PlatformAnalyticsPage';
import { ReportsExportsPage } from './pages/ReportsExportsPage';
import { RolesPermissionsPage } from './pages/RolesPermissionsPage';

export function App({
  initialRole = 'super_admin',
  apiBaseUrlOverride,
  fetchImpl,
}: {
  initialRole?: PlatformRole;
  apiBaseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.removeAttribute('data-contrast');
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider initialRole={initialRole}>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<ProtectedRoute resource="dashboard"><DashboardPage apiBaseUrlOverride={apiBaseUrlOverride} fetchImpl={fetchImpl} /></ProtectedRoute>} />

            <Route path="/live-activity" element={<ProtectedRoute resource="live_activity"><LiveActivityPage /></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute resource="alerts"><AlertsCenterPage /></ProtectedRoute>} />
            <Route path="/alerts/:alertId" element={<ProtectedRoute resource="alerts"><AlertsCenterPage /></ProtectedRoute>} />

            <Route path="/organizations" element={<ProtectedRoute resource="organizations"><OrganizationsPage /></ProtectedRoute>} />
            <Route path="/organizations/:orgId" element={<ProtectedRoute resource="organizations"><OrganizationsPage /></ProtectedRoute>} />

            <Route path="/events" element={<ProtectedRoute resource="events"><EventsPage /></ProtectedRoute>} />
            <Route path="/events/:eventId" element={<ProtectedRoute resource="events"><EventsPage /></ProtectedRoute>} />

            <Route path="/customers" element={<ProtectedRoute resource="customers"><CustomersPage /></ProtectedRoute>} />
            <Route path="/customers/:customerId" element={<ProtectedRoute resource="customers"><CustomersPage /></ProtectedRoute>} />

            <Route path="/bookings" element={<ProtectedRoute resource="orders"><BookingsOrdersPage /></ProtectedRoute>} />
            <Route path="/bookings/:bookingRef" element={<ProtectedRoute resource="orders"><BookingsOrdersPage /></ProtectedRoute>} />
            <Route path="/orders" element={<Navigate to="/bookings" replace />} />

            <Route path="/tickets" element={<ProtectedRoute resource="tickets"><TicketsInventoryPage /></ProtectedRoute>} />

            <Route path="/financial-management" element={<ProtectedRoute resource="finance"><FinancialManagementPage /></ProtectedRoute>} />
            <Route path="/financial-management/:section" element={<ProtectedRoute resource="finance"><FinancialManagementPage /></ProtectedRoute>} />
            <Route path="/finance" element={<Navigate to="/financial-management" replace />} />

            <Route path="/platform-team" element={<ProtectedRoute resource="team"><PlatformTeamPage /></ProtectedRoute>} />
            <Route path="/platform-team/:memberId" element={<ProtectedRoute resource="team"><PlatformTeamPage /></ProtectedRoute>} />
            <Route path="/team" element={<Navigate to="/platform-team" replace />} />

            <Route path="/gate-operations" element={<ProtectedRoute resource="gates"><GateOperationsPage /></ProtectedRoute>} />
            <Route path="/gates" element={<Navigate to="/gate-operations" replace />} />

            <Route path="/support" element={<ProtectedRoute resource="support"><SupportChatsPage /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute resource="notifications"><NotificationsPage /></ProtectedRoute>} />

            <Route path="/platform-analytics" element={<ProtectedRoute resource="analytics"><PlatformAnalyticsPage /></ProtectedRoute>} />
            <Route path="/platform-analytics/:section" element={<ProtectedRoute resource="analytics"><PlatformAnalyticsPage /></ProtectedRoute>} />
            <Route path="/analytics" element={<Navigate to="/platform-analytics" replace />} />

            <Route path="/reports" element={<ProtectedRoute resource="reports"><ReportsExportsPage /></ProtectedRoute>} />

            <Route path="/roles-permissions" element={<ProtectedRoute resource="roles"><RolesPermissionsPage /></ProtectedRoute>} />
            <Route path="/roles-permissions/:roleId" element={<ProtectedRoute resource="roles"><RolesPermissionsPage /></ProtectedRoute>} />
            <Route path="/roles" element={<Navigate to="/roles-permissions" replace />} />

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AppShell>
      </AuthProvider>
    </BrowserRouter>
  );
}
