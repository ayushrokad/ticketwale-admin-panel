import type { OrganizerPermissionResource, OrganizerRole } from '../../../types/organizer';

/**
 * Strict role-based permission matrix for the Organizer Panel.
 * Client-side checks govern UI presentation and route guards;
 * the backend remains authoritative for all API mutations.
 */
export const ORGANIZER_ROLE_PERMISSIONS: Record<OrganizerRole, OrganizerPermissionResource[]> = {
  organizer: [
    'dashboard',
    'organization_setup',
    'events',
    'create_event',
    'zones',
    'tickets',
    'analytics',
    'team',
    'assignments',
    'free_tickets',
    'orders',
    'notifications',
    'profile',
  ],
  admin: [
    'dashboard',
    'events',
    'zones',
    'tickets',
    'team',
    'assignments',
    'free_tickets',
    'notifications',
    'profile',
  ],
  sub_admin: [
    'dashboard',
    'scanner',
    'team',
    'assignments',
    'free_tickets',
    'notifications',
    'profile',
  ],
  gate_staff: [
    'scanner',
    'tickets',
    'notifications',
    'profile',
  ],
};

export function hasOrganizerPermission(
  role: OrganizerRole,
  resource: OrganizerPermissionResource
): boolean {
  return ORGANIZER_ROLE_PERMISSIONS[role]?.includes(resource) ?? false;
}

export const ORGANIZER_ROLE_LABELS: Record<OrganizerRole, string> = {
  organizer: 'Organizer',
  admin: 'Admin',
  sub_admin: 'Sub Admin',
  gate_staff: 'Gate Staff',
};

const ROLE_WEIGHT: Record<OrganizerRole, number> = {
  organizer: 4,
  admin: 3,
  sub_admin: 2,
  gate_staff: 1,
};

export function canManageMemberRole(
  actorRole: OrganizerRole,
  targetRole: OrganizerRole
): boolean {
  return ROLE_WEIGHT[actorRole] > ROLE_WEIGHT[targetRole];
}
