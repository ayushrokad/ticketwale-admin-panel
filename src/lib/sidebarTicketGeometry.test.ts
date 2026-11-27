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

test('Sidebar v3.0 color tokens match approved dark graphite & canvas palette', () => {
  assert.equal(SIDEBAR_V3_TOKENS.colors.sidebarBg, '#141715')
  assert.equal(SIDEBAR_V3_TOKENS.colors.dashboardCanvas, '#F4F5F3')
  assert.equal(SIDEBAR_V3_TOKENS.colors.activeTicketBg, '#F4F5F3')
  assert.equal(SIDEBAR_V3_TOKENS.colors.activeIcon, '#A8C000')
  assert.equal(SIDEBAR_V3_TOKENS.colors.activeText, '#141715')
  assert.equal(SIDEBAR_V3_TOKENS.colors.inactiveIcon, '#A5ADA6')
  assert.equal(SIDEBAR_V3_TOKENS.colors.inactiveText, '#D4DAD5')
  assert.equal(SIDEBAR_V3_TOKENS.colors.perforation, '#141715')
})

test('Sidebar v3.0 dimensions enforce 48px slots and centered 44px active ticket', () => {
  const { dimensions } = SIDEBAR_V3_TOKENS
  assert.equal(dimensions.slotHeight, 48)
  assert.equal(dimensions.activeTicketHeight, 44)
  assert.equal(dimensions.minHitHeight, 48)
  assert.equal(dimensions.iconSize, 16)
  assert.equal(dimensions.labelSize, 14)
  assert.equal(dimensions.labelLineHeight, 20)
  assert.equal(dimensions.iconLabelGap, 10)
  assert.equal(dimensions.leftInset, 12)
  assert.equal(dimensions.leftCornerRadius, 16)
  assert.equal(dimensions.leftNotchRadius, 11)
  assert.equal(dimensions.rightPunchRadius, 9)
  assert.equal(dimensions.perforationInset, 22)
  assert.equal(dimensions.perforationStroke, 1.5)
  assert.equal(dimensions.perforationDash, 4)
  assert.equal(dimensions.perforationGap, 6)
  assert.equal(dimensions.headingBottomGap, 12)
  assert.equal(dimensions.groupSeparation, 20)

  // Vertically centered 44px ticket inside 48px slot
  assert.equal(TICKET_Y0, 2)
  assert.equal(TICKET_Y1, 46)
  assert.equal(TICKET_Y1 - TICKET_Y0, 44)
  assert.equal(TICKET_MID_Y, 24)
})

test('Expanded and rail SVG ticket paths are valid, flush, and non-NaN', () => {
  const expandedPath = getTicketChipPath(248, false)
  assert.ok(!expandedPath.includes('NaN'), 'Expanded path must not contain NaN')
  assert.ok(expandedPath.includes('L 249 2 L 249 46'), 'Expanded right edge extends flush past 248px')
  assert.ok(expandedPath.includes('A 9 9 0 0 0'), 'Upper/lower right punches use 9px radius')
  assert.ok(expandedPath.includes('A 11 11 0 0 0'), 'Left semicircular notch uses 11px radius')
  assert.ok(expandedPath.includes('A 16 16 0 0 1'), 'Left corners use 16px radius')

  const railPath = getTicketChipPath(76, true)
  const railMetrics = getTicketMetrics(true)
  assert.ok(!railPath.includes('NaN'), 'Collapsed rail path must not contain NaN')
  assert.ok(railPath.includes('L 77 2 L 77 46'), 'Collapsed right edge extends flush past 76px')
  assert.ok(railMetrics.perfInset < 22)
})
