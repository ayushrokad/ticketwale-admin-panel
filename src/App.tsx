import React, { Suspense, lazy } from 'react'
import { MotionConfig } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { OrganizerManagementLayout } from '@/components/layout/OrganizerManagementLayout'
import { StateBanner } from '@/components/shared/StateBanner'
import { Button } from '@/components/ui/button'
import { AppSessionProvider, useAppSession } from '@/context/AppSessionContext'
import { canAccessModule, getRoleHomeRoute, ROLE_LABELS } from '@/lib/permissions'
import { LoginPage } from '@/pages/LoginPage'
import type { AppModule, UserRole } from '@/types/ticketwale'

const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
)
const AdminDashboardPage = lazy(() =>
  import('@/pages/RoleDashboards').then((m) => ({ default: m.AdminDashboardPage }))
)
const SubAdminDashboardPage = lazy(() =>
  import('@/pages/RoleDashboards').then((m) => ({ default: m.SubAdminDashboardPage }))
)
const GateStaffDashboardPage = lazy(() =>
  import('@/pages/RoleDashboards').then((m) => ({ default: m.GateStaffDashboardPage }))
)
const EventsPage = lazy(() =>
  import('@/pages/EventsPage').then((m) => ({ default: m.EventsPage }))
)
const EventDetailsPage = lazy(() =>
  import('@/pages/EventDetailsPage').then((m) => ({ default: m.EventDetailsPage }))
)
const EventCreationPage = lazy(() =>
  import('@/pages/EventCreationPage').then((m) => ({ default: m.EventCreationPage }))
)
const ZoneCreationPage = lazy(() =>
  import('@/pages/ZoneCreationPage').then((m) => ({ default: m.ZoneCreationPage }))
)
const ZoneDetailsPage = lazy(() =>
  import('@/pages/ZoneDetailsPage').then((m) => ({ default: m.ZoneDetailsPage }))
)
const OrganizationPage = lazy(() =>
  import('@/pages/OrganizationPage').then((m) => ({ default: m.OrganizationPage }))
)
const OrdersPage = lazy(() =>
  import('@/pages/OrdersPage').then((m) => ({ default: m.OrdersPage }))
)
const NotificationsPage = lazy(() =>
  import('@/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
)
const TeamPage = lazy(() =>
  import('@/pages/TeamPage').then((m) => ({ default: m.TeamPage }))
)
const AnalyticsPage = lazy(() =>
  import('@/pages/SecondaryPages').then((m) => ({ default: m.AnalyticsPage }))
)
const TicketsPage = lazy(() =>
  import('@/pages/SecondaryPages').then((m) => ({ default: m.TicketsPage }))
)
const FreeTicketsPage = lazy(() =>
  import('@/pages/SecondaryPages').then((m) => ({ default: m.FreeTicketsPage }))
)
const ScannerPage = lazy(() =>
  import('@/pages/SecondaryPages').then((m) => ({ default: m.ScannerPage }))
)
const ScanHistoryPage = lazy(() =>
  import('@/pages/SecondaryPages').then((m) => ({ default: m.ScanHistoryPage }))
)
const SettingsPage = lazy(() =>
  import('@/pages/SecondaryPages').then((m) => ({ default: m.SettingsPage }))
)

function PageFallback() {
  return (
    <div className="rounded-2xl border border-tw-border bg-white p-8 text-sm text-tw-ink-muted">
      Loading view...
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAppSession()
  if (!currentUser) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function RoleRedirect() {
  const { currentUser } = useAppSession()
  if (!currentUser) return <Navigate to="/login" replace />
  return <Navigate to={getRoleHomeRoute(currentUser.role)} replace />
}

function UnauthorizedState({ message }: { message: string }) {
  const { currentUser } = useAppSession()
  const navigate = useNavigate()
  return (
    <StateBanner
      tone="error"
      title="Unauthorized Access"
      description={message}
      action={
        currentUser ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => navigate(getRoleHomeRoute(currentUser.role), { replace: true })}
          >
            Go to {ROLE_LABELS[currentUser.role]} Dashboard
          </Button>
        ) : null
      }
    />
  )
}

function RequireRole({
  allowedRole,
  children,
}: {
  allowedRole: UserRole
  children: React.ReactNode
}) {
  const { currentUser } = useAppSession()
  if (!currentUser) return <Navigate to="/login" replace />
  if (currentUser.role !== allowedRole) {
    return (
      <UnauthorizedState
        message={`Your role (${ROLE_LABELS[currentUser.role]}) is not authorized to open the ${ROLE_LABELS[allowedRole]} workspace.`}
      />
    )
  }
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>
}

function RequireModule({
  module,
  children,
}: {
  module: AppModule
  children: React.ReactNode
}) {
  const { currentUser } = useAppSession()
  if (!currentUser) return <Navigate to="/login" replace />
  if (!canAccessModule(currentUser.role, module)) {
    return (
      <UnauthorizedState
        message={`Your current role (${ROLE_LABELS[currentUser.role]}) does not have permission to access this route.`}
      />
    )
  }
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppSessionProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            {/* Dedicated Full-Page Creation Layout (No Management Sidebar) */}
            <Route
              path="/events/create"
              element={
                <RequireAuth>
                  <RequireModule module="create_event">
                    <EventCreationPage />
                  </RequireModule>
                </RequireAuth>
              }
            />
            <Route
              path="/events/:eventId/edit"
              element={
                <RequireAuth>
                  <RequireModule module="events">
                    <EventCreationPage />
                  </RequireModule>
                </RequireAuth>
              }
            />
            <Route
              path="/events/:eventId/zones/create"
              element={
                <RequireAuth>
                  <RequireModule module="zones">
                    <ZoneCreationPage />
                  </RequireModule>
                </RequireAuth>
              }
            />

            {/* Role-Aware Management Layout */}
            <Route
              path="/"
              element={
                <RequireAuth>
                  <OrganizerManagementLayout />
                </RequireAuth>
              }
            >
              <Route index element={<RoleRedirect />} />
              <Route path="dashboard" element={<RoleRedirect />} />

              <Route
                path="organizer"
                element={
                  <RequireRole allowedRole="ORGANIZER">
                    <DashboardPage />
                  </RequireRole>
                }
              />
              <Route
                path="admin"
                element={
                  <RequireRole allowedRole="ADMIN">
                    <AdminDashboardPage />
                  </RequireRole>
                }
              />
              <Route
                path="sub-admin"
                element={
                  <RequireRole allowedRole="SUB_ADMIN">
                    <SubAdminDashboardPage />
                  </RequireRole>
                }
              />
              <Route
                path="gate-staff"
                element={
                  <RequireRole allowedRole="GATE_STAFF">
                    <GateStaffDashboardPage />
                  </RequireRole>
                }
              />

              <Route
                path="events"
                element={
                  <RequireModule module="events">
                    <EventsPage />
                  </RequireModule>
                }
              />
              <Route
                path="events/:eventId"
                element={
                  <RequireModule module="events">
                    <EventDetailsPage />
                  </RequireModule>
                }
              />
              <Route
                path="events/:eventId/zones/:zoneId"
                element={
                  <RequireModule module="zones">
                    <ZoneDetailsPage />
                  </RequireModule>
                }
              />
              <Route
                path="organization"
                element={
                  <RequireModule module="organization_setup">
                    <OrganizationPage />
                  </RequireModule>
                }
              />
              <Route
                path="analytics"
                element={
                  <RequireModule module="analytics">
                    <AnalyticsPage />
                  </RequireModule>
                }
              />
              <Route
                path="tickets"
                element={
                  <RequireModule module="tickets">
                    <TicketsPage />
                  </RequireModule>
                }
              />
              <Route
                path="orders"
                element={
                  <RequireModule module="orders">
                    <OrdersPage />
                  </RequireModule>
                }
              />
              <Route
                path="notifications"
                element={
                  <RequireModule module="notifications">
                    <NotificationsPage />
                  </RequireModule>
                }
              />
              <Route
                path="team"
                element={
                  <RequireModule module="team">
                    <TeamPage />
                  </RequireModule>
                }
              />
              <Route
                path="free-tickets"
                element={
                  <RequireModule module="free_tickets">
                    <FreeTicketsPage />
                  </RequireModule>
                }
              />
              <Route
                path="scanner"
                element={
                  <RequireModule module="scanner">
                    <ScannerPage />
                  </RequireModule>
                }
              />
              <Route
                path="scan-history"
                element={
                  <RequireModule module="scan_history">
                    <ScanHistoryPage />
                  </RequireModule>
                }
              />
              <Route
                path="settings"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <SettingsPage />
                  </Suspense>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AppSessionProvider>
    </MotionConfig>
  )
}

export default App
