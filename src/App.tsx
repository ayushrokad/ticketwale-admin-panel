import React, { Suspense, lazy } from 'react'
import { MotionConfig } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { OrganizerManagementLayout } from '@/components/layout/OrganizerManagementLayout'
import { AppSessionProvider, useAppSession } from '@/context/AppSessionContext'
import { canAccessModule, getRoleHomeRoute, ROLE_LABELS } from '@/lib/permissions'
import { AccessDeniedPage } from '@/pages/AccessDeniedPage'
import { LoginPage } from '@/pages/LoginPage'
import { SplashPage } from '@/pages/SplashPage'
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
const EventLocationPickerPage = lazy(() =>
  import('@/pages/EventLocationPickerPage').then((m) => ({ default: m.EventLocationPickerPage }))
)
const EventZonesPage = lazy(() =>
  import('@/pages/EventZonesPage').then((m) => ({ default: m.EventZonesPage }))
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
const TicketDetailsPage = lazy(() =>
  import('@/pages/TicketDetailsPage').then((m) => ({ default: m.TicketDetailsPage }))
)
const OrdersPage = lazy(() =>
  import('@/pages/OrdersPage').then((m) => ({ default: m.OrdersPage }))
)
const OrderDetailsPage = lazy(() =>
  import('@/pages/OrderDetailsPage').then((m) => ({ default: m.OrderDetailsPage }))
)
const NotificationsPage = lazy(() =>
  import('@/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
)
const ManualVerificationPage = lazy(() =>
  import('@/pages/ManualVerificationPage').then((m) => ({ default: m.ManualVerificationPage }))
)
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
)
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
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
      <AccessDeniedPage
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
      <AccessDeniedPage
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
            {/* Page 1: Splash & Session Recovery Entry */}
            <Route path="/" element={<SplashPage />} />
            <Route path="/splash" element={<SplashPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Dedicated Full-Page Creation & Map Picker Layouts (No Management Sidebar) */}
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
              path="/events/create/location"
              element={
                <RequireAuth>
                  <RequireModule module="create_event">
                    <EventLocationPickerPage />
                  </RequireModule>
                </RequireAuth>
              }
            />
            <Route
              path="/events/:eventId/edit"
              element={
                <RequireAuth>
                  <RequireModule module="create_event">
                    <EventCreationPage />
                  </RequireModule>
                </RequireAuth>
              }
            />
            <Route
              path="/events/:eventId/edit/location"
              element={
                <RequireAuth>
                  <RequireModule module="create_event">
                    <EventLocationPickerPage />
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
            <Route
              path="/events/:eventId/zones/:zoneId/edit"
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
              element={
                <RequireAuth>
                  <OrganizerManagementLayout />
                </RequireAuth>
              }
            >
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

              {/* Organization Setup & Existing Details */}
              <Route
                path="organizations/create"
                element={
                  <RequireModule module="organization_setup">
                    <OrganizationPage />
                  </RequireModule>
                }
              />
              <Route
                path="organization"
                element={<Navigate to="/organizations/create" replace />}
              />

              {/* Events & Zones */}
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
                path="events/:eventId/zones"
                element={
                  <RequireModule module="zones">
                    <EventZonesPage />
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

              {/* Commercial & Analytics */}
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
                path="tickets/:ticketId"
                element={
                  <RequireModule module="tickets">
                    <TicketDetailsPage />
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
                path="orders/:orderId"
                element={
                  <RequireModule module="orders">
                    <OrderDetailsPage />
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

              {/* Team & Gate Operations */}
              <Route
                path="team"
                element={
                  <RequireModule module="team">
                    <TeamPage />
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
                path="scanner/manual"
                element={
                  <RequireModule module="scanner">
                    <ManualVerificationPage />
                  </RequireModule>
                }
              />
              <Route
                path="scanner/history"
                element={
                  <RequireModule module="scan_history">
                    <ScanHistoryPage />
                  </RequireModule>
                }
              />
              <Route
                path="scan-history"
                element={<Navigate to="/scanner/history" replace />}
              />

              {/* Account & Global Utilities */}
              <Route
                path="notifications"
                element={
                  <RequireModule module="notifications">
                    <NotificationsPage />
                  </RequireModule>
                }
              />
              <Route
                path="profile"
                element={
                  <RequireModule module="profile">
                    <ProfilePage />
                  </RequireModule>
                }
              />
              <Route
                path="settings"
                element={
                  <RequireModule module="settings">
                    <SettingsPage />
                  </RequireModule>
                }
              />
              <Route path="access-denied" element={<AccessDeniedPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppSessionProvider>
    </MotionConfig>
  )
}

export default App
