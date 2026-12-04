import type { AdminUser, PermissionAction, PermissionResource, PlatformRole } from '../types/auth';
import type { NavItem } from '../types/navigation';

/**
 * Granular RBAC matrix (resource + action).
 * Client-side checks govern presentation only; authoritative authorization
 * MUST be enforced server-side for every query, mutation, and export.
 */
export const ROLE_PERMISSIONS: Record<PlatformRole, Partial<Record<PermissionResource, PermissionAction[]>>> = {
  super_admin: {
    dashboard: ['view', 'export', 'manage', 'sensitive'],
    live_activity: ['view', 'export'],
    alerts: ['view', 'edit', 'manage'],
    organizations: ['view', 'create', 'edit', 'export', 'manage', 'sensitive'],
    events: ['view', 'create', 'edit', 'export', 'manage'],
    customers: ['view', 'edit', 'export', 'manage', 'sensitive'],
    orders: ['view', 'export', 'manage', 'sensitive'],
    tickets: ['view', 'export', 'manage'],
    finance: ['view', 'edit', 'export', 'manage', 'reconcile', 'sensitive'],
    team: ['view', 'create', 'edit', 'manage'],
    gates: ['view', 'export', 'manage'],
    support: ['view', 'edit', 'manage'],
    notifications: ['view', 'create', 'manage', 'export'],
    analytics: ['view', 'export'],
    reports: ['view', 'create', 'export', 'manage'],
    roles: ['view', 'create', 'edit', 'manage'],
  },
  platform_admin: {
    dashboard: ['view', 'export'],
    live_activity: ['view', 'export'],
    alerts: ['view', 'edit', 'manage'],
    organizations: ['view', 'edit', 'export', 'manage'],
    events: ['view', 'edit', 'export', 'manage'],
    customers: ['view', 'edit', 'export', 'manage'],
    orders: ['view', 'export', 'manage'],
    tickets: ['view', 'export', 'manage'],
    finance: ['view'],
    team: ['view', 'create', 'edit', 'manage'],
    gates: ['view', 'export', 'manage'],
    support: ['view', 'edit', 'manage'],
    notifications: ['view', 'create', 'manage', 'export'],
    analytics: ['view', 'export'],
    reports: ['view', 'create', 'export'],
    roles: ['view'],
  },
  finance_manager: {
    dashboard: ['view', 'export', 'sensitive'],
    live_activity: ['view'],
    alerts: ['view', 'edit'],
    organizations: ['view', 'export'],
    events: ['view'],
    orders: ['view', 'export', 'sensitive'],
    finance: ['view', 'edit', 'export', 'manage', 'reconcile', 'sensitive'],
    analytics: ['view', 'export'],
    reports: ['view', 'create', 'export'],
  },
  operations_manager: {
    dashboard: ['view'],
    live_activity: ['view', 'export'],
    alerts: ['view', 'edit', 'manage'],
    organizations: ['view', 'manage'],
    events: ['view', 'edit', 'manage'],
    orders: ['view'],
    tickets: ['view', 'manage'],
    gates: ['view', 'export', 'manage'],
    support: ['view'],
    notifications: ['view', 'create'],
    analytics: ['view'],
  },
  support_executive: {
    dashboard: ['view'],
    alerts: ['view'],
    organizations: ['view'],
    events: ['view'],
    customers: ['view', 'edit'],
    orders: ['view'],
    tickets: ['view'],
    support: ['view', 'edit', 'manage'],
    notifications: ['view'],
  },
  event_moderator: {
    dashboard: ['view'],
    alerts: ['view'],
    organizations: ['view'],
    events: ['view', 'edit', 'manage'],
    tickets: ['view'],
    gates: ['view'],
  },
};

export function hasPermission(
  role: PlatformRole,
  resource: PermissionResource,
  action: PermissionAction = 'view'
): boolean {
  const allowed = ROLE_PERMISSIONS[role]?.[resource];
  return Boolean(allowed && allowed.includes(action));
}

export function canViewFinancialAmounts(role: PlatformRole): boolean {
  return role === 'super_admin' || role === 'platform_admin' || role === 'finance_manager';
}

export const ROLE_PRESETS: Record<PlatformRole, AdminUser> = {
  super_admin: {
    displayName: 'Platform Owner',
    role: 'super_admin',
    roleLabel: 'Super Admin',
    emailMasked: 'o***@ticketwale.in',
    mfaVerified: true,
    department: 'Executive',
    sessionStatus: 'Active MFA',
  },
  platform_admin: {
    displayName: 'Platform Lead',
    role: 'platform_admin',
    roleLabel: 'Platform Admin',
    emailMasked: 'a***@ticketwale.in',
    mfaVerified: true,
    department: 'Platform Ops',
    sessionStatus: 'Active MFA',
  },
  finance_manager: {
    displayName: 'Finance Controller',
    role: 'finance_manager',
    roleLabel: 'Finance Manager',
    emailMasked: 'f***@ticketwale.in',
    mfaVerified: true,
    department: 'Finance',
    sessionStatus: 'Active MFA',
  },
  operations_manager: {
    displayName: 'Operations Lead',
    role: 'operations_manager',
    roleLabel: 'Operations Manager',
    emailMasked: 'o***@ticketwale.in',
    mfaVerified: true,
    department: 'Gate & Live Ops',
    sessionStatus: 'Active MFA',
  },
  support_executive: {
    displayName: 'Support Specialist',
    role: 'support_executive',
    roleLabel: 'Support Executive',
    emailMasked: 's***@ticketwale.in',
    mfaVerified: true,
    department: 'Customer Care',
    sessionStatus: 'Active MFA',
  },
  event_moderator: {
    displayName: 'Catalog Reviewer',
    role: 'event_moderator',
    roleLabel: 'Event Moderator',
    emailMasked: 'm***@ticketwale.in',
    mfaVerified: true,
    department: 'Trust & Catalog',
    sessionStatus: 'Active MFA',
  },
};

export const MASTER_NAVIGATION: NavItem[] = [
  { id: 'dashboard', label: 'Main Dashboard', path: '/dashboard', category: 'Overview', resource: 'dashboard', implemented: true, moduleNumber: 'Page 01', description: 'Platform-wide business, financial, customer, event, and operational overview' },
  { id: 'live-activity', label: 'Live Activity', path: '/live-activity', category: 'Overview', resource: 'live_activity', implemented: true, moduleNumber: 'Page 02', description: 'Chronological stream of platform events and administrative actions' },
  { id: 'alerts-center', label: 'Alerts Center', path: '/alerts', category: 'Overview', resource: 'alerts', implemented: true, moduleNumber: 'Page 03', description: 'Financial, inventory, operational, and system exception triage' },
  { id: 'organizations', label: 'Organizations', path: '/organizations', category: 'Business', resource: 'organizations', implemented: true, moduleNumber: 'Page 04', description: 'Registered organizations, event performance, financials, and collection setup' },
  { id: 'events', label: 'Events', path: '/events', category: 'Business', resource: 'events', implemented: true, moduleNumber: 'Page 05', description: 'Cross-platform event directory, zones, categories, inventory, and check-ins' },
  { id: 'customers', label: 'Customers', path: '/customers', category: 'Business', resource: 'customers', implemented: true, moduleNumber: 'Page 06', description: 'Customer accounts, bookings, tickets, spend history, and masked PII' },
  { id: 'bookings', label: 'Bookings & Orders', path: '/bookings', category: 'Business', resource: 'orders', implemented: true, moduleNumber: 'Page 07', description: 'Central order directory, verified payment timelines, refunds, and entry logs' },
  { id: 'tickets', label: 'Tickets & Inventory', path: '/tickets', category: 'Business', resource: 'tickets', implemented: true, moduleNumber: 'Page 08', description: 'Ticket issuance, zone capacity, QR lookup, and complimentary allocations' },
  { id: 'financial-management', label: 'Financial Management', path: '/financial-management', category: 'Finance', resource: 'finance', implemented: true, moduleNumber: 'Page 09', description: 'Hybrid collection models, commissions, organizer balances, refunds, payouts, and reconciliation' },
  { id: 'platform-team', label: 'Platform Team', path: '/platform-team', category: 'Operations', resource: 'team', implemented: true, moduleNumber: 'Page 10', description: 'Internal platform employees separated from organizer-managed staff' },
  { id: 'gate-operations', label: 'Gate Operations', path: '/gate-operations', category: 'Operations', resource: 'gates', implemented: true, moduleNumber: 'Page 11', description: 'Ticket validation telemetry, scan history, and gate staff operations' },
  { id: 'support', label: 'Support & Chats', path: '/support', category: 'Operations', resource: 'support', implemented: true, moduleNumber: 'Page 12', description: 'Customer and organizer conversation inbox with linked booking context' },
  { id: 'notifications', label: 'Notifications', path: '/notifications', category: 'Operations', resource: 'notifications', implemented: true, moduleNumber: 'Page 13', description: 'Notification delivery history, channel receipts, and announcements' },
  { id: 'platform-analytics', label: 'Platform Analytics', path: '/platform-analytics', category: 'Insights', resource: 'analytics', implemented: true, moduleNumber: 'Page 14', description: 'Multi-domain analytics across business, finance, bookings, events, orgs, customers, and gates' },
  { id: 'reports', label: 'Reports & Exports', path: '/reports', category: 'Insights', resource: 'reports', implemented: true, moduleNumber: 'Page 15', description: 'Configurable report builder, export formats, and history' },
  { id: 'roles-permissions', label: 'Roles & Permissions', path: '/roles-permissions', category: 'Administration', resource: 'roles', implemented: true, moduleNumber: 'Page 16', description: 'Granular module, action, financial, and sensitive-data access matrix' },
];
