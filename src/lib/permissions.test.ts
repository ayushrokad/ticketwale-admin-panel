import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canAccessModule,
  canCreateZoneForEvent,
  canDeleteEvent,
  canEditEvent,
  canPublishEvent,
  getAllowedTeamTabs,
  getCreatableMemberRoles,
  getRoleHomeRoute,
} from './permissions.ts'
import type { EventRecord } from '../types/ticketwale.ts'

const baseEvent: EventRecord = {
  id: 'evt-1',
  name: 'Sample Event',
  description: 'Test',
  category: 'Sports',
  status: 'DRAFT',
  eventStartsAt: '2027-01-15T10:00:00Z',
  eventEndsAt: '2027-01-16T22:00:00Z',
  bookingStartsAt: '2026-12-15T10:00:00Z',
  bookingEndsAt: '2027-01-15T09:00:00Z',
  venueName: 'Main Ground',
  pinCode: '390007',
  city: 'Vadodara',
  state: 'Gujarat',
  address: 'Alkapuri',
  locationLink: 'https://maps.google.com',
  refundPolicy: 'Non-refundable',
  zonesCount: 0,
  totalCapacity: 0,
  ticketsSold: 0,
  revenue: 0,
  assignedGateStaffIds: [],
}

test('role module capability matrix matches Ticketwale Figma specification', () => {
  // Organizer
  assert.equal(canAccessModule('ORGANIZER', 'organization_setup'), true)
  assert.equal(canAccessModule('ORGANIZER', 'analytics'), true)
  assert.equal(canAccessModule('ORGANIZER', 'orders'), true)
  assert.equal(canAccessModule('ORGANIZER', 'notifications'), true)
  assert.equal(canAccessModule('ORGANIZER', 'profile'), true)
  assert.equal(canAccessModule('ORGANIZER', 'create_event'), true)
  assert.equal(canAccessModule('ORGANIZER', 'scanner'), false)

  // Admin: Analytics and Create Event hidden; Scanner disabled
  assert.equal(canAccessModule('ADMIN', 'organization_setup'), false)
  assert.equal(canAccessModule('ADMIN', 'events'), true)
  assert.equal(canAccessModule('ADMIN', 'tickets'), true)
  assert.equal(canAccessModule('ADMIN', 'orders'), true)
  assert.equal(canAccessModule('ADMIN', 'notifications'), true)
  assert.equal(canAccessModule('ADMIN', 'profile'), true)
  assert.equal(canAccessModule('ADMIN', 'assign_gate_staff'), true)
  assert.equal(canAccessModule('ADMIN', 'analytics'), false)
  assert.equal(canAccessModule('ADMIN', 'create_event'), false)
  assert.equal(canAccessModule('ADMIN', 'scanner'), false)

  // Sub Admin: Scanner, Scan History, Team, Gate Staff Assignment, Free Ticket history/return
  assert.equal(canAccessModule('SUB_ADMIN', 'scanner'), true)
  assert.equal(canAccessModule('SUB_ADMIN', 'scan_history'), true)
  assert.equal(canAccessModule('SUB_ADMIN', 'team'), true)
  assert.equal(canAccessModule('SUB_ADMIN', 'assign_gate_staff'), true)
  assert.equal(canAccessModule('SUB_ADMIN', 'orders'), false)
  assert.equal(canAccessModule('SUB_ADMIN', 'events'), false)
  assert.equal(canAccessModule('SUB_ADMIN', 'notifications'), true)
  assert.equal(canAccessModule('SUB_ADMIN', 'profile'), true)

  // Gate Staff: Dashboard, Scanner, Scan History, Notifications, Profile, Settings only
  assert.equal(canAccessModule('GATE_STAFF', 'scanner'), true)
  assert.equal(canAccessModule('GATE_STAFF', 'scan_history'), true)
  assert.equal(canAccessModule('GATE_STAFF', 'notifications'), true)
  assert.equal(canAccessModule('GATE_STAFF', 'profile'), true)
  assert.equal(canAccessModule('GATE_STAFF', 'assign_gate_staff'), false)
  assert.equal(canAccessModule('GATE_STAFF', 'team'), false)
  assert.equal(canAccessModule('GATE_STAFF', 'orders'), false)
  assert.equal(canAccessModule('GATE_STAFF', 'events'), false)
})

test('team tabs and creatable member roles enforce role hierarchy', () => {
  assert.deepEqual(getAllowedTeamTabs('ORGANIZER'), ['ALL', 'ADMIN', 'SUB_ADMIN', 'GATE_STAFF'])
  assert.deepEqual(getAllowedTeamTabs('ADMIN'), ['ALL', 'SUB_ADMIN', 'GATE_STAFF'])
  assert.deepEqual(getAllowedTeamTabs('SUB_ADMIN'), ['GATE_STAFF'])
  assert.deepEqual(getAllowedTeamTabs('GATE_STAFF'), [])

  assert.deepEqual(getCreatableMemberRoles('ORGANIZER'), ['ADMIN', 'SUB_ADMIN', 'GATE_STAFF'])
  assert.deepEqual(getCreatableMemberRoles('ADMIN'), ['SUB_ADMIN', 'GATE_STAFF'])
  assert.deepEqual(getCreatableMemberRoles('SUB_ADMIN'), ['GATE_STAFF'])
  assert.deepEqual(getCreatableMemberRoles('GATE_STAFF'), [])

  assert.equal(getRoleHomeRoute('ORGANIZER'), '/organizer')
  assert.equal(getRoleHomeRoute('ADMIN'), '/admin')
  assert.equal(getRoleHomeRoute('SUB_ADMIN'), '/sub-admin')
  assert.equal(getRoleHomeRoute('GATE_STAFF'), '/gate-staff')
})

test('event publishing, deletion, and booking-start lock rules', () => {
  assert.equal(canPublishEvent('ORGANIZER', { zonesCount: 0 }), false)
  assert.equal(canPublishEvent('ORGANIZER', { zonesCount: 1 }), true)
  assert.equal(canPublishEvent('ADMIN', { zonesCount: 1 }), true)

  assert.equal(canDeleteEvent('ORGANIZER', { zonesCount: 0 }), true)
  assert.equal(canDeleteEvent('ORGANIZER', { zonesCount: 1 }), false)
  assert.equal(canDeleteEvent('ADMIN', { zonesCount: 0 }), false)

  const beforeBooking = new Date('2026-12-01T00:00:00Z')
  const afterBooking = new Date('2026-12-20T00:00:00Z')
  assert.equal(canEditEvent('ORGANIZER', baseEvent, beforeBooking), true)
  assert.equal(canEditEvent('ADMIN', baseEvent, beforeBooking), false)
  assert.equal(canCreateZoneForEvent('ADMIN', baseEvent, beforeBooking), true)
  assert.equal(canEditEvent('ORGANIZER', baseEvent, afterBooking), false)
  assert.equal(canCreateZoneForEvent('ADMIN', baseEvent, afterBooking), false)
})
