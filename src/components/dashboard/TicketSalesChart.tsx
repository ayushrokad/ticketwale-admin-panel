import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { AggregatedSalesPoint, AggregationGrain } from '@/lib/adminDashboardMetrics'
import { formatCurrencyINR, formatNumber } from '@/lib/utils'

interface TicketSalesChartProps {
  points: AggregatedSalesPoint[]
  metricMode: 'tickets' | 'revenue'
  grain: AggregationGrain
  emptyTitle?: string
  emptyDescription?: string
  emptyActionLabel?: string
  onEmptyAction?: () => void
}

function computeYAxisTicks(maxValue: number): number[] {
  if (maxValue <= 0) return [0, 10, 20, 30]
  const rawStep = maxValue / 3
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)))
  const residual = rawStep / magnitude
  let niceMultiplier = 1
  if (residual > 5) niceMultiplier = 10
  else if (residual > 2) niceMultiplier = 5
  else if (residual > 1) niceMultiplier = 2
  const step = Math.max(1, niceMultiplier * magnitude)
  return [0, step, step * 2, step * 3]
}

function formatCompactTick(val: number, metricMode: 'tickets' | 'revenue'): string {
  if (metricMode === 'revenue') {
    if (val >= 100000) return `₹${(val / 100000).toFixed(val % 100000 === 0 ? 0 : 1)}L`
    if (val >= 1000) return `₹${Math.round(val / 1000)}k`
    return `₹${val}`
  }
  if (val >= 1000) return `${(val / 1000).toFixed(1)}k`
  return String(val)
}

export function TicketSalesChart({
  points,
  metricMode,
  grain,
  emptyTitle = 'No sales data in this period',
  emptyDescription = 'Ticket sales trend points appear automatically as confirmed orders are recorded.',
  emptyActionLabel,
  onEmptyAction,
}: TicketSalesChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const gradientId = useId()
  const [width, setWidth] = useState(620)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextW = Math.round(entry.contentRect.width)
        if (nextW > 120) setWidth(nextW)
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setActiveIndex(null)
  }, [points, metricMode, grain])

  const height = 216
  const padLeft = width < 420 ? 38 : 46
  const padRight = 14
  const padTop = 14
  const padBottom = 30
  const plotW = Math.max(80, width - padLeft - padRight)
  const plotH = height - padTop - padBottom

  const values = useMemo(
    () => points.map((p) => (metricMode === 'revenue' ? p.revenue : p.ticketsSold)),
    [points, metricMode]
  )

  const maxDataVal = values.length > 0 ? Math.max(...values) : 0
  const yTicks = useMemo(() => computeYAxisTicks(maxDataVal), [maxDataVal])
  const yMax = Math.max(yTicks[yTicks.length - 1], maxDataVal, 1)

  const coords = useMemo(() => {
    if (points.length === 0) return []
    return points.map((pt, i) => {
      const val = metricMode === 'revenue' ? pt.revenue : pt.ticketsSold
      const x =
        points.length === 1
          ? padLeft + plotW / 2
          : padLeft + (i / (points.length - 1)) * plotW
      const y = padTop + plotH - (val / yMax) * plotH
      return { x, y, val, pt }
    })
  }, [points, metricMode, padLeft, plotW, padTop, plotH, yMax])

  const linePath = useMemo(() => {
    if (coords.length === 0) return ''
    return coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ')
  }, [coords])

  const areaPath = useMemo(() => {
    if (coords.length === 0) return ''
    const baseY = (padTop + plotH).toFixed(1)
    if (coords.length === 1) {
      const c = coords[0]
      return `M ${(c.x - 18).toFixed(1)} ${baseY} L ${(c.x - 18).toFixed(1)} ${c.y.toFixed(1)} L ${(c.x + 18).toFixed(1)} ${c.y.toFixed(1)} L ${(c.x + 18).toFixed(1)} ${baseY} Z`
    }
    const first = coords[0]
    const last = coords[coords.length - 1]
    return `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`
  }, [coords, linePath, padTop, plotH])

  const xTickIndices = useMemo(() => {
    if (coords.length <= 1) return coords.map((_, i) => i)
    const maxLabels = width < 420 ? 4 : width < 580 ? 5 : 7
    if (coords.length <= maxLabels) return coords.map((_, i) => i)
    const step = Math.ceil((coords.length - 1) / (maxLabels - 1))
    const idxs: number[] = []
    for (let i = 0; i < coords.length; i += step) idxs.push(i)
    if (idxs[idxs.length - 1] !== coords.length - 1) {
      // Avoid crowding last two labels
      if (coords.length - 1 - idxs[idxs.length - 1] < Math.max(1, Math.floor(step / 2))) {
        idxs[idxs.length - 1] = coords.length - 1
      } else {
        idxs.push(coords.length - 1)
      }
    }
    return idxs
  }, [coords, width])

  if (points.length === 0) {
    return (
      <div
        ref={containerRef}
        className="flex h-[216px] flex-col items-center justify-center rounded-xl border border-dashed border-tw-border bg-tw-canvas/60 px-6 text-center"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-tw-border bg-white text-tw-ink-muted">
          <BarChart3 className="h-4.5 w-4.5" />
        </div>
        <p className="mt-3 text-sm font-semibold text-tw-ink">{emptyTitle}</p>
        <p className="mt-1 max-w-md text-xs text-tw-ink-muted leading-relaxed">
          {emptyDescription}
        </p>
        {emptyActionLabel && onEmptyAction && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={onEmptyAction}
          >
            {emptyActionLabel}
          </Button>
        )}
      </div>
    )
  }

  const activeCoord = activeIndex !== null ? coords[activeIndex] : null
  const avgValue =
    values.length > 0 ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : 0

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="relative w-full select-none"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Ticket sales performance ${grain} chart`}
          className="block w-full overflow-visible"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A8C000" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#DFFF64" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal dashed gridlines (subtle ticket perforation rhythm) + Y labels */}
          {yTicks.map((tick) => {
            const y = padTop + plotH - (tick / yMax) * plotH
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={padLeft + plotW}
                  y2={y}
                  stroke={tick === 0 ? '#E2E5DE' : '#E9ECE8'}
                  strokeDasharray={tick === 0 ? undefined : '3 4'}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[#5A625E] text-[11px] tw-tabular"
                >
                  {formatCompactTick(tick, metricMode)}
                </text>
              </g>
            )
          })}

          {/* Area fill & crisp line */}
          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="#141715"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Active vertical hover crosshair + dot */}
          {activeCoord && (
            <g>
              <line
                x1={activeCoord.x}
                y1={padTop}
                x2={activeCoord.x}
                y2={padTop + plotH}
                stroke="#CBD0C5"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r={5}
                fill="#DFFF64"
                stroke="#141715"
                strokeWidth={2}
              />
            </g>
          )}

          {/* Sparse non-active point markers when <= 14 points */}
          {coords.length <= 14 &&
            coords.map((c, idx) =>
              idx === activeIndex ? null : (
                <circle
                  key={c.pt.key}
                  cx={c.x}
                  cy={c.y}
                  r={3}
                  fill="#FFFFFF"
                  stroke="#556600"
                  strokeWidth={1.75}
                />
              )
            )}

          {/* X-axis labels */}
          {xTickIndices.map((idx) => {
            const c = coords[idx]
            if (!c) return null
            const anchor =
              idx === 0 && coords.length > 1
                ? 'start'
                : idx === coords.length - 1 && coords.length > 1
                  ? 'end'
                  : 'middle'
            return (
              <text
                key={c.pt.key}
                x={c.x}
                y={height - 8}
                textAnchor={anchor}
                className="fill-[#5A625E] text-[11px] tw-tabular"
              >
                {c.pt.label}
              </text>
            )
          })}

          {/* Interactive hit targets */}
          {coords.map((c, idx) => {
            const colWidth =
              coords.length === 1 ? plotW : Math.max(12, plotW / coords.length)
            const xStart = Math.max(padLeft, c.x - colWidth / 2)
            const clampedW = Math.min(colWidth, padLeft + plotW - xStart)
            return (
              <rect
                key={`hit-${c.pt.key}`}
                x={xStart}
                y={padTop}
                width={Math.max(8, clampedW)}
                height={plotH}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${c.pt.rangeLabel}: ${formatNumber(c.pt.ticketsSold)} tickets, ${formatCurrencyINR(c.pt.revenue)}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onBlur={() => setActiveIndex(null)}
                className="cursor-pointer focus:outline-none"
              />
            )
          })}
        </svg>

        {/* Tooltip */}
        {activeCoord && (
          <div
            role="status"
            className="pointer-events-none absolute top-1 z-10 min-w-[148px] rounded-xl border border-white/10 bg-[#141715] px-3 py-2 text-xs text-white shadow-md"
            style={{
              left: `${Math.min(
                Math.max(activeCoord.x - 74, padLeft),
                Math.max(padLeft, width - 160)
              )}px`,
            }}
          >
            <p className="text-[11px] font-medium text-[#A5ADA6]">
              {activeCoord.pt.rangeLabel}
            </p>
            <p className="mt-0.5 font-semibold tw-tabular text-[#DFFF64]">
              {formatNumber(activeCoord.pt.ticketsSold)} tickets sold
            </p>
            <p className="text-[11px] tw-tabular text-[#D4DAD5]">
              {formatCurrencyINR(activeCoord.pt.revenue)} · {formatNumber(activeCoord.pt.ordersCount)}{' '}
              {activeCoord.pt.ordersCount === 1 ? 'order' : 'orders'}
            </p>
          </div>
        )}
      </div>

      {/* Legend & subtle summary strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E9ECE8] pt-2.5 text-xs text-tw-ink-muted">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-tw-ink">
            <span className="h-2 w-2 rounded-full bg-[#A8C000] ring-2 ring-[#141715]/15" />
            {metricMode === 'revenue' ? 'Gross ticket revenue' : 'Paid tickets sold'}
          </span>
          <span className="tw-tabular">
            Peak:{' '}
            <strong className="font-semibold text-tw-ink">
              {metricMode === 'revenue'
                ? formatCurrencyINR(maxDataVal)
                : formatNumber(maxDataVal)}
            </strong>
          </span>
          <span className="tw-tabular hidden sm:inline">
            Avg/{grain === 'daily' ? 'day' : grain === 'weekly' ? 'week' : 'month'}:{' '}
            <strong className="font-semibold text-tw-ink">
              {metricMode === 'revenue'
                ? formatCurrencyINR(avgValue)
                : formatNumber(avgValue)}
            </strong>
          </span>
        </div>
        <span className="text-[11px] text-tw-ink-muted">Hover or focus points to inspect</span>
      </div>
    </div>
  )
}
