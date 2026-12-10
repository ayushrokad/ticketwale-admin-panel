import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { OrganizerAnalyticsPage } from '../../features/organizer/analytics/OrganizerAnalyticsPage';
import { CreateEditAssignmentPage } from '../../features/organizer/assignments/CreateEditAssignmentPage';
import { StaffAssignmentPage } from '../../features/organizer/assignments/StaffAssignmentPage';
import { OrganizerAuthProvider, useOrganizerAuth } from '../../features/organizer/auth/OrganizerAuthContext';
import { OrganizerDashboardPage } from '../../features/organizer/dashboard/OrganizerDashboardPage';
import { CreateEditEventPage } from '../../features/organizer/events/CreateEditEventPage';
import { EventDetailsPage } from '../../features/organizer/events/EventDetailsPage';
import { OrganizerEventsPage } from '../../features/organizer/events/OrganizerEventsPage';
import { CreateEditComplimentaryPage } from '../../features/organizer/free-tickets/CreateEditComplimentaryPage';
import { CreateTeamMemberPage } from '../../features/organizer/members/CreateTeamMemberPage';
import { ManageTeamMemberPage } from '../../features/organizer/members/ManageTeamMemberPage';
import { TeamManagementPage } from '../../features/organizer/members/TeamManagementPage';
import { OrganizerNotificationsPage } from '../../features/organizer/notifications/OrganizerNotificationsPage';
import { OrganizerOrdersPage } from '../../features/organizer/orders/OrganizerOrdersPage';
import { OrganizationSetupPage } from '../../features/organizer/organization/OrganizationSetupPage';
import { OrganizerMorePage } from '../../features/organizer/profile/OrganizerMorePage';
import { OrganizerProfilePage } from '../../features/organizer/profile/OrganizerProfilePage';
import { ScannerPage } from '../../features/organizer/scanner/ScannerPage';
import { OrganizerTicketsPage } from '../../features/organizer/tickets/OrganizerTicketsPage';
import { CreateEditZonePage } from '../../features/organizer/zones/CreateEditZonePage';
import type { OrganizerPermissionResource } from '../../types/organizer';
import { OrganizerShell } from './OrganizerShell';

function LegacyComplimentaryEditRedirect() {
  const { allocationId } = useParams();
  return <Navigate to={`/organizer/tickets/allocations/${allocationId ?? ''}/edit`} replace />;
}

function ProtectedOrganizerRoute({
  resource,
  anyOf,
  children,
}: {
  resource?: OrganizerPermissionResource;
  anyOf?: OrganizerPermissionResource[];
  children: React.ReactNode;
}) {
  const { isAuthenticated, can, user } = useOrganizerAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const fallbackHome = user?.role === 'gate_staff' ? '/organizer/scanner' : '/organizer/dashboard';
  const fallbackLabel = user?.role === 'gate_staff' ? 'Return to Scanner' : 'Return to Dashboard';
  const allowed = anyOf ? anyOf.some((r) => can(r)) : resource ? can(resource) : true;

  if (!allowed) {
    return (
      <section
        role="alert"
        className="tw-card"
        style={{
          maxWidth: 500,
          margin: 'var(--space-6) auto',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--space-3)',
        }}
      >
        <StatusBadge tone="danger" label="Restricted Module" />
        <ShieldAlert size={28} strokeWidth={1.5} style={{ color: 'var(--danger)' }} aria-hidden="true" />
        <h2 className="type-title">Access Denied</h2>
        <p className="type-callout" style={{ color: 'var(--text-secondary)', margin: 0 }}>
          Your current role does not have permission to access this Organizer module.
        </p>
        <Link to={fallbackHome} style={{ textDecoration: 'none' }}>
          <Button variant="primary">{fallbackLabel}</Button>
        </Link>
      </section>
    );
  }

  return <>{children}</>;
}

function OrganizerHomeRedirect() {
  const { user } = useOrganizerAuth();
  return (
    <Navigate
      to={user?.role === 'gate_staff' ? '/organizer/scanner' : '/organizer/dashboard'}
      replace
    />
  );
}

export function OrganizerRoutes({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const sharedProps = { baseUrlOverride, fetchImpl };

  return (
    <OrganizerAuthProvider>
      <Routes>
        <Route path="login" element={<Navigate to="/login" replace />} />
        <Route
          path="*"
          element={
            <OrganizerShell>
              <Routes>
                <Route index element={<OrganizerHomeRedirect />} />
                <Route
                  path="dashboard"
                  element={
                    <ProtectedOrganizerRoute resource="dashboard">
                      <OrganizerDashboardPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="organizations/create"
                  element={
                    <ProtectedOrganizerRoute resource="organization_setup">
                      <OrganizationSetupPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="events"
                  element={
                    <ProtectedOrganizerRoute resource="events">
                      <OrganizerEventsPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="events/create"
                  element={
                    <ProtectedOrganizerRoute resource="create_event">
                      <CreateEditEventPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="events/:eventId/edit"
                  element={
                    <ProtectedOrganizerRoute resource="events">
                      <CreateEditEventPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="events/:eventId/zones/create"
                  element={
                    <ProtectedOrganizerRoute resource="zones">
                      <CreateEditZonePage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="events/:eventId/zones/:zoneId/edit"
                  element={
                    <ProtectedOrganizerRoute resource="zones">
                      <CreateEditZonePage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="events/:eventId"
                  element={
                    <ProtectedOrganizerRoute resource="events">
                      <EventDetailsPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="analytics"
                  element={
                    <ProtectedOrganizerRoute resource="analytics">
                      <OrganizerAnalyticsPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <ProtectedOrganizerRoute resource="analytics">
                      <OrganizerAnalyticsPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="tickets"
                  element={
                    <ProtectedOrganizerRoute anyOf={['tickets', 'free_tickets']}>
                      <OrganizerTicketsPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="free-tickets"
                  element={
                    <ProtectedOrganizerRoute resource="free_tickets">
                      <OrganizerTicketsPage {...sharedProps} forcedTab="complimentary" />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="tickets/allocations/create"
                  element={
                    <ProtectedOrganizerRoute resource="free_tickets">
                      <CreateEditComplimentaryPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="tickets/allocations/:allocationId/edit"
                  element={
                    <ProtectedOrganizerRoute resource="free_tickets">
                      <CreateEditComplimentaryPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="tickets/complimentary"
                  element={<Navigate to="/organizer/tickets?tab=complimentary" replace />}
                />
                <Route
                  path="tickets/complimentary/create"
                  element={<Navigate to="/organizer/tickets/allocations/create" replace />}
                />
                <Route
                  path="tickets/complimentary/:allocationId/edit"
                  element={<LegacyComplimentaryEditRedirect />}
                />
                <Route
                  path="staff/workspace"
                  element={
                    <ProtectedOrganizerRoute resource="team">
                      <TeamManagementPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="staff/workspace/create"
                  element={
                    <ProtectedOrganizerRoute resource="team">
                      <CreateTeamMemberPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="staff/workspace/:memberId/edit"
                  element={
                    <ProtectedOrganizerRoute resource="team">
                      <ManageTeamMemberPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="staff/workspace/:memberId"
                  element={
                    <ProtectedOrganizerRoute resource="team">
                      <ManageTeamMemberPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="assignments"
                  element={
                    <ProtectedOrganizerRoute resource="assignments">
                      <StaffAssignmentPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="assignments/create"
                  element={
                    <ProtectedOrganizerRoute resource="assignments">
                      <CreateEditAssignmentPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="assignments/:assignmentId/edit"
                  element={
                    <ProtectedOrganizerRoute resource="assignments">
                      <CreateEditAssignmentPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="orders"
                  element={
                    <ProtectedOrganizerRoute resource="orders">
                      <OrganizerOrdersPage />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="scanner"
                  element={
                    <ProtectedOrganizerRoute resource="scanner">
                      <ScannerPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="scanner/*"
                  element={
                    <ProtectedOrganizerRoute resource="scanner">
                      <ScannerPage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="notifications"
                  element={
                    <ProtectedOrganizerRoute resource="notifications">
                      <OrganizerNotificationsPage />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="more"
                  element={
                    <ProtectedOrganizerRoute resource="profile">
                      <OrganizerMorePage />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route
                  path="profile"
                  element={
                    <ProtectedOrganizerRoute resource="profile">
                      <OrganizerProfilePage {...sharedProps} />
                    </ProtectedOrganizerRoute>
                  }
                />
                <Route path="*" element={<OrganizerHomeRedirect />} />
              </Routes>
            </OrganizerShell>
          }
        />
      </Routes>
    </OrganizerAuthProvider>
  );
}
