import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SIDEBAR_V3_TOKENS,
  TICKET_MID_Y,
  TICKET_Y0,
  TICKET_Y1,
  getTicketChipPath,
  getTicketMetrics,
} from './sidebarTicketGeometry.ts'

test('Sidebar v3.1 color tokens match approved dark graphite & canvas palette', () => {
  assert.equal(SIDEBAR_V3_TOKENS.colors.sidebarBg, '#141715')
  assert.equal(SIDEBAR_V3_TOKENS.colors.dashboardCanvas, '#F4F5F3')
  assert.equal(SIDEBAR_V3_TOKENS.colors.activeTicketBg, '#F4F5F3')
  assert.equal(SIDEBAR_V3_TOKENS.colors.activeIcon, '#A8C000')
  assert.equal(SIDEBAR_V3_TOKENS.colors.activeText, '#141715')
  assert.equal(SIDEBAR_V3_TOKENS.colors.inactiveIcon, '#A5ADA6')
  assert.equal(SIDEBAR_V3_TOKENS.colors.inactiveText, '#D4DAD5')
  assert.equal(SIDEBAR_V3_TOKENS.colors.perforation, '#141715')
})

test('Sidebar v3.1 dimensions enforce 48px slots and centered 44px active ticket', () => {
  const { dimensions } = SIDEBAR_V3_TOKENS
  assert.equal(dimensions.slotHeight, 48)
  assert.equal(dimensions.activeTicketHeight, 44)
  assert.equal(dimensions.minHitHeight, 48)
  assert.equal(dimensions.iconSize, 16)
  assert.equal(dimensions.labelSize, 14)
  assert.equal(dimensions.labelLineHeight, 20)
  assert.equal(dimensions.iconLabelGap, 10)
  assert.equal(dimensions.leftInset, 12)
  assert.equal(dimensions.leftCornerRadius, 14)
  assert.equal(dimensions.leftNotchRadius, 7)
  assert.equal(dimensions.rightFilletRadius, 12)
  assert.equal(dimensions.perforationInset, 20)
  assert.equal(dimensions.perforationStroke, 1.5)
  assert.equal(dimensions.perforationDash, 3)
  assert.equal(dimensions.perforationGap, 5)
  assert.equal(dimensions.headingBottomGap, 12)
  assert.equal(dimensions.groupSeparation, 20)

  // Vertically centered 44px ticket inside 48px slot
  assert.equal(TICKET_Y0, 2)
  assert.equal(TICKET_Y1, 46)
  assert.equal(TICKET_Y1 - TICKET_Y0, 44)
  assert.equal(TICKET_MID_Y, 24)
})

test('Expanded and rail SVG ticket paths generate valid balanced concave curves without NaN', () => {
  const expandedPath = getTicketChipPath(248, false)
  const railPath = getTicketChipPath(76, true)

  assert.ok(expandedPath.startsWith('M 26 2'))
  assert.ok(!expandedPath.includes('NaN'))
  assert.ok(expandedPath.includes('A 12 12 0 0 0 249 -10')) // Balanced top concave fillet
  assert.ok(expandedPath.includes('A 12 12 0 0 0 236 46')) // Balanced bottom concave fillet

  assert.ok(railPath.startsWith('M 20 2'))
  assert.ok(!railPath.includes('NaN'))
  assert.ok(railPath.includes('A 10 10 0 0 0 77 -8')) // Balanced rail top concave fillet
  assert.ok(railPath.includes('A 10 10 0 0 0 66 46')) // Balanced rail bottom concave fillet
})

test('Collapsed rail metrics preserve proportional ticket notches and concave fillets', () => {
  const rail = getTicketMetrics(true)
  assert.equal(rail.x0, 8)
  assert.equal(rail.rCorner, 12)
  assert.equal(rail.rLeftNotch, 6)
  assert.equal(rail.rFillet, 10)
  assert.equal(rail.perfInset, 14)

  const expanded = getTicketMetrics(false)
  assert.equal(expanded.x0, 12)
  assert.equal(expanded.rCorner, 14)
  assert.equal(expanded.rLeftNotch, 7)
  assert.equal(expanded.rFillet, 12)
  assert.equal(expanded.perfInset, 20)
})
