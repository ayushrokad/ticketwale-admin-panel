import React from 'react'
import {
  SIDEBAR_V3_TOKENS,
  TICKET_Y0,
  TICKET_Y1,
  getTicketChipPath,
  getTicketMetrics,
} from '@/lib/sidebarTicketGeometry'

export { SIDEBAR_V3_TOKENS }

export interface TicketNavChipOverlayProps {
  sidebarWidth: number
  isCollapsed: boolean
  activeY: number
  contentHeight: number
  animate: boolean
}

/**
 * Full-height vector overlay rendering the active ticket silhouette and perforated stub seam.
 * Translates vertically as one cohesive SVG group across navigation slots.
 * Features balanced concave transition fillets connecting cleanly to the dashboard canvas.
 */
export const TicketNavChipOverlay: React.FC<TicketNavChipOverlayProps> = ({
  sidebarWidth,
  isCollapsed,
  activeY,
  contentHeight,
  animate,
}) => {
  const metrics = getTicketMetrics(isCollapsed)
  const perfX = sidebarWidth - metrics.perfInset
  const perfY1 = TICKET_Y0 + 4
  const perfY2 = TICKET_Y1 - 4
  const { colors, dimensions, animation } = SIDEBAR_V3_TOKENS

  return (
    <svg
      style={{ height: contentHeight > 0 ? `${contentHeight}px` : '100%' }}
      className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible z-0"
      aria-hidden="true"
    >
      <g
        style={{
          transform: `translateY(${activeY}px)`,
          transition: animate
            ? `transform ${animation.durationMs}ms ${animation.easing}`
            : 'none',
          opacity: activeY >= 0 ? 1 : 0,
        }}
      >
        <path
          d={getTicketChipPath(sidebarWidth, isCollapsed)}
          fill={colors.activeTicketBg}
        />
        <line
          x1={perfX}
          y1={perfY1}
          x2={perfX}
          y2={perfY2}
          stroke={colors.perforation}
          strokeOpacity="0.16"
          strokeWidth={dimensions.perforationStroke}
          strokeDasharray={`${dimensions.perforationDash} ${dimensions.perforationGap}`}
        />
      </g>
    </svg>
  )
}
