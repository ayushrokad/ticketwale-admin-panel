/**
 * Ticketwale Sidebar Design Specification v3.0 — Shared Design Tokens & Vector Geometry
 */
export const SIDEBAR_V3_TOKENS = {
  colors: {
    sidebarBg: '#141715',
    dashboardCanvas: '#F4F5F3',
    activeTicketBg: '#F4F5F3',
    activeIcon: '#A8C000',
    activeText: '#141715',
    inactiveIcon: '#A5ADA6',
    inactiveText: '#D4DAD5',
    perforation: '#141715',
    groupLabel: '#7D867F',
  },
  dimensions: {
    expandedWidth: 248,
    railWidth: 76,
    slotHeight: 48,
    activeTicketHeight: 44,
    minHitHeight: 48,
    iconSize: 16,
    labelSize: 14,
    labelLineHeight: 20,
    iconLabelGap: 10,
    leftInset: 12,
    leftCornerRadius: 16,
    leftNotchRadius: 11,
    rightPunchRadius: 9,
    perforationInset: 22,
    perforationStroke: 1.5,
    perforationDash: 4,
    perforationGap: 6,
    headingBottomGap: 12,
    groupSeparation: 20,
  },
  animation: {
    durationMs: 280,
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
} as const

export interface TicketGeometryMetrics {
  x0: number
  rCorner: number
  rLeftNotch: number
  rRightPunch: number
  perfInset: number
}

export function getTicketMetrics(isCollapsed: boolean): TicketGeometryMetrics {
  if (isCollapsed) {
    return {
      x0: 8,
      rCorner: 12,
      rLeftNotch: 8,
      rRightPunch: 6,
      perfInset: 14,
    }
  }

  return {
    x0: SIDEBAR_V3_TOKENS.dimensions.leftInset,
    rCorner: SIDEBAR_V3_TOKENS.dimensions.leftCornerRadius,
    rLeftNotch: SIDEBAR_V3_TOKENS.dimensions.leftNotchRadius,
    rRightPunch: SIDEBAR_V3_TOKENS.dimensions.rightPunchRadius,
    perfInset: SIDEBAR_V3_TOKENS.dimensions.perforationInset,
  }
}

const { slotHeight: SLOT_HEIGHT, activeTicketHeight: TICKET_HEIGHT } = SIDEBAR_V3_TOKENS.dimensions
export const TICKET_Y0 = (SLOT_HEIGHT - TICKET_HEIGHT) / 2 // 2px top offset within 48px slot
export const TICKET_Y1 = TICKET_Y0 + TICKET_HEIGHT // 46px
export const TICKET_MID_Y = (TICKET_Y0 + TICKET_Y1) / 2 // 24px

/**
 * Generates an exact vector SVG path for the Ticket Navigation Chip (v3.0).
 *
 * When left corner radius + left punch radius exceed half the ticket height (e.g. 16 + 11 > 22),
 * computes the analytical circle-circle intersection so the semicircular notch cuts cleanly
 * into the rounded left profile without self-intersection.
 */
export function getTicketChipPath(sidebarWidth: number, isCollapsed: boolean): string {
  const { x0, rCorner, rLeftNotch, rRightPunch, perfInset } = getTicketMetrics(isCollapsed)
  const perfX = sidebarWidth - perfInset
  const rightEdge = sidebarWidth + 1 // Flush attachment into dashboard canvas (clipped cleanly at edge)
  const halfH = TICKET_HEIGHT / 2

  let leftEdgeSegment: string[]
  if (rCorner + rLeftNotch <= halfH) {
    leftEdgeSegment = [
      `A ${rCorner} ${rCorner} 0 0 1 ${x0} ${TICKET_Y1 - rCorner}`,
      `L ${x0} ${TICKET_MID_Y + rLeftNotch}`,
      `A ${rLeftNotch} ${rLeftNotch} 0 0 0 ${x0} ${TICKET_MID_Y - rLeftNotch}`,
      `L ${x0} ${TICKET_Y0 + rCorner}`,
      `A ${rCorner} ${rCorner} 0 0 1 ${x0 + rCorner} ${TICKET_Y0}`,
    ]
  } else {
    const cx1 = rCorner
    const cy1 = TICKET_Y0 + rCorner
    const cx2 = 0
    const cy2 = TICKET_MID_Y
    const dx = cx2 - cx1
    const dy = cy2 - cy1
    const d = Math.hypot(dx, dy)
    const a = (rCorner * rCorner - rLeftNotch * rLeftNotch + d * d) / (2 * d)
    const h = Math.sqrt(Math.max(0, rCorner * rCorner - a * a))
    const px = cx1 + (a * dx) / d
    const py = cy1 + (a * dy) / d
    const p1x = px + (h * -dy) / d
    const p1y = py + (h * dx) / d
    const p2x = px - (h * -dy) / d
    const p2y = py - (h * dx) / d
    const useP1 = p1y < p2y
    const ix = Number((x0 + (useP1 ? p1x : p2x)).toFixed(3))
    const iyTop = Number((useP1 ? p1y : p2y).toFixed(3))
    const iyBot = Number((TICKET_Y1 - (iyTop - TICKET_Y0)).toFixed(3))

    leftEdgeSegment = [
      `A ${rCorner} ${rCorner} 0 0 1 ${ix} ${iyBot}`,
      `A ${rLeftNotch} ${rLeftNotch} 0 0 0 ${ix} ${iyTop}`,
      `A ${rCorner} ${rCorner} 0 0 1 ${x0 + rCorner} ${TICKET_Y0}`,
    ]
  }

  return [
    `M ${x0 + rCorner} ${TICKET_Y0}`,
    `L ${perfX - rRightPunch} ${TICKET_Y0}`,
    `A ${rRightPunch} ${rRightPunch} 0 0 0 ${perfX + rRightPunch} ${TICKET_Y0}`,
    `L ${rightEdge} ${TICKET_Y0}`,
    `L ${rightEdge} ${TICKET_Y1}`,
    `L ${perfX + rRightPunch} ${TICKET_Y1}`,
    `A ${rRightPunch} ${rRightPunch} 0 0 0 ${perfX - rRightPunch} ${TICKET_Y1}`,
    `L ${x0 + rCorner} ${TICKET_Y1}`,
    ...leftEdgeSegment,
    `Z`,
  ].join(' ')
}
