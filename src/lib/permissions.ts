import type { AppModule, EventRecord, TeamMember, UserRole } from '../types/ticketwale.ts'

export const ROLE_LABELS: Record<UserRole, string> = {
  ORGANIZER: 'Organizer',
  ADMIN: 'Admin',
  SUB_ADMIN: 'Sub Admin',
  GATE_STAFF: 'Gate Staff',
}

export const ROLE_TITLES: Record<UserRole, string> = {
  ORGANIZER: 'Organizer',
  ADMIN: 'Administrator',
  SUB_ADMIN: 'Sub Admin',
  GATE_STAFF: 'Gate Staff',
}

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  ORGANIZER: '/organizer',
  ADMIN: '/admin',
  SUB_ADMIN: '/sub-admin',
  GATE_STAFF: '/gate-staff',
}

export function getRoleHomeRoute(role: UserRole): string {
  return ROLE_HOME_ROUTES[role]
}

export const ROLE_HIERARCHY_DESCRIPTIONS: Record<UserRole, string> = {
  ORGANIZER: 'Owns organization setup and the full event lifecycle.',
  ADMIN: 'Manages event operations and subordinate accounts.',
  SUB_ADMIN: 'Coordinates Gate Staff and ticket validation operations.',
  GATE_STAFF: 'Scans attendee QR tickets and confirms venue entry.',
}

export const ROLE_MODULE_ACCESS: Record<UserRole, Partial<Record<AppModule, boolean | 'history_return'>>> = {
  ORGANIZER: {
    dashboard: true,
    organization_setup: true,
    create_event: true,
    events: true,
    zones: true,
    tickets: true,
    orders: true,
    analytics: true,
    team: true,
    assign_gate_staff: true,
    free_tickets: true,
    scanner: false,
    scan_history: false,
    notifications: true,
    settings: true,
  },
  ADMIN: {
    dashboard: true,
    organization_setup: false,
    create_event: false,
    events: true,
    zones: true,
    tickets: true,
    orders: true,
    analytics: false, // Hidden for Admin in current architecture
    team: true,
    assign_gate_staff: true,
    free_tickets: true,
    scanner: false,
    scan_history: false,
    notifications: true,
    settings: true,
  },
  SUB_ADMIN: {
    dashboard: true,
    organization_setup: false,
    create_event: false,
    events: false,
    zones: false,
    tickets: false,
    orders: false,
    analytics: false,
    team: true,
    assign_gate_staff: false, // Reconciled with GEMINI.md matrix: only Organizer and Admin assign Gate Staff
    free_tickets: 'history_return',
    scanner: true,
    scan_history: true,
    notifications: true,
    settings: true,
  },
  GATE_STAFF: {
    dashboard: true,
    organization_setup: false,
    create_event: false,
    events: false,
    zones: false,
    tickets: false,
    orders: false,
    analytics: false,
    team: false,
    assign_gate_staff: false,
    free_tickets: false,
    scanner: true,
    scan_history: true,
    notifications: true,
    settings: true,
  },
}

export function canAccessModule(role: UserRole, module: AppModule): boolean {
  return Boolean(ROLE_MODULE_ACCESS[role]?.[module])
}

export function getAllowedTeamTabs(role: UserRole): Array<'ALL' | TeamMember['role']> {
  switch (role) {
    case 'ORGANIZER':
      return ['ALL', 'ADMIN', 'SUB_ADMIN', 'GATE_STAFF']
    case 'ADMIN':
      return ['ALL', 'SUB_ADMIN', 'GATE_STAFF']
    case 'SUB_ADMIN':
      return ['GATE_STAFF']
    default:
      return []
  }
}

export function getCreatableMemberRoles(role: UserRole): Array<TeamMember['role']> {
  switch (role) {
    case 'ORGANIZER':
      return ['ADMIN', 'SUB_ADMIN', 'GATE_STAFF']
    case 'ADMIN':
      return ['SUB_ADMIN', 'GATE_STAFF']
    case 'SUB_ADMIN':
      return ['GATE_STAFF']
    default:
      return []
  }
}

export function canManageMember(actorRole: UserRole, targetRole: TeamMember['role']): boolean {
  return getCreatableMemberRoles(actorRole).includes(targetRole)
}

export function hasBookingStarted(event: Pick<EventRecord, 'bookingStartsAt'>, now = new Date()): boolean {
  return now.getTime() >= new Date(event.bookingStartsAt).getTime()
}

export function canEditEvent(role: UserRole, event: EventRecord, now = new Date()): boolean {
  if (!canAccessModule(role, 'events')) return false
  // Event editing is hidden after booking starts
  return !hasBookingStarted(event, now)
}

export function canCreateZoneForEvent(role: UserRole, event: EventRecord, now = new Date()): boolean {
  if (!canAccessModule(role, 'zones')) return false
  // Zone creation is disabled after booking starts
  return !hasBookingStarted(event, now)
}

export function canPublishEvent(role: UserRole, event: Pick<EventRecord, 'zonesCount'>): boolean {
  if (!canAccessModule(role, 'events')) return false
  // Publishing requires at least one zone
  return event.zonesCount >= 1
}

export function canDeleteEvent(role: UserRole, event: Pick<EventRecord, 'zonesCount'>): boolean {
  // Event deletion is Organizer-only and requires no zones
  return role === 'ORGANIZER' && event.zonesCount === 0
}
