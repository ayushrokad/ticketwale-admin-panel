export type PlatformRole =
  | 'super_admin'
  | 'platform_admin'
  | 'finance_manager'
  | 'operations_manager'
  | 'support_executive'
  | 'event_moderator';

/**
 * Existing product-level roles from Ticketwale Figma & Mobile specs.
 * Strictly separated from internal PlatformRole accounts.
 */
export type ProductRole = 'org_admin' | 'org_sub_admin' | 'gate_staff';

export type PermissionResource =
  | 'dashboard'
  | 'live_activity'
  | 'alerts'
  | 'organizations'
  | 'events'
  | 'customers'
  | 'orders'
  | 'tickets'
  | 'finance'
  | 'team'
  | 'gates'
  | 'support'
  | 'notifications'
  | 'analytics'
  | 'reports'
  | 'roles';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'export'
  | 'manage'
  | 'reconcile'
  | 'sensitive';

export interface AdminUser {
  displayName: string;
  role: PlatformRole;
  roleLabel: string;
  emailMasked: string;
  mfaVerified: boolean;
  department: string;
  sessionStatus: 'Active MFA' | 'Standard';
}
