import { AlertTriangle, ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn, formatNumber } from '@/lib/utils'

export interface CapacityBarItem {
  id: string
  label: string
  sublabel?: string
  total: number
  sold: number
  hold?: number
  available: number
  metaRight?: string
}

interface CapacityBarListProps {
  items: CapacityBarItem[]
  onSelectItem?: (item: CapacityBarItem) => void
  emptyText?: string
  className?: string
}

/**
 * Horizontal proportional fill-bar breakdown replacing text-heavy 5-column metric strips.
 * Preserves exact negative-availability anomaly values without clamping to zero.
 */
export function CapacityBarList({
  items,
  onSelectItem,
  emptyText = 'No capacity metrics available yet.',
  className,
}: CapacityBarListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-tw-border px-4 py-6 text-center text-xs text-tw-ink-muted">
        {emptyText}
      </div>
    )
  }

  return (
    <div className={cn('space-y-2', className)}>
      {items.map((item) => {
        const safeTotal = item.total > 0 ? item.total : 1
        const soldPct = Math.max(0, Math.min(100, Math.round((item.sold / safeTotal) * 100)))
        const holdPct = Math.max(
          0,
          Math.min(100 - soldPct, Math.round(((item.hold ?? 0) / safeTotal) * 100))
        )
        const hasNegative = item.available < 0
        const interactive = Boolean(onSelectItem)

        const content = (
          <div className="relative overflow-hidden rounded-xl border border-tw-border bg-tw-surface px-3.5 py-2.5 text-left transition-colors hover:border-tw-border-strong">
            {/* Proportional Sold Fill + Reserved Hold Band */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 flex opacity-70"
              style={{ width: `${Math.min(100, soldPct + holdPct)}%` }}
            >
              <div
                className={cn(
                  'h-full transition-all',
                  hasNegative ? 'bg-red-100' : 'bg-tw-lime-soft'
                )}
                style={{ width: `${soldPct + holdPct > 0 ? (soldPct / (soldPct + holdPct)) * 100 : 0}%` }}
              />
              {holdPct > 0 ? (
                <div
                  className="h-full bg-amber-100/90 transition-all"
                  style={{ width: `${(holdPct / (soldPct + holdPct)) * 100}%` }}
                />
              ) : null}
            </div>

            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold text-tw-ink">{item.label}</span>
                  {hasNegative ? (
                    <Badge variant="danger">
                      <AlertTriangle className="h-3 w-3" />
                      Overbooked ({item.available})
                    </Badge>
                  ) : null}
                </div>
                {item.sublabel ? (
                  <p className="truncate text-[11px] text-tw-ink-muted mt-0.5">{item.sublabel}</p>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-2.5 tw-tabular">
                <div className="text-right">
                  <p className="text-xs font-bold text-tw-ink">
                    {formatNumber(item.sold)} / {formatNumber(item.total)} sold
                  </p>
                  <p
                    className={cn(
                      'text-[11px] font-medium',
                      hasNegative ? 'text-tw-error font-semibold' : 'text-tw-ink-muted'
                    )}
                  >
                    {item.metaRight ?? `${formatNumber(item.available)} avail`}
                    {(item.hold ?? 0) > 0 ? ` • ${formatNumber(item.hold ?? 0)} hold` : ''}
                  </p>
                </div>
                {interactive ? (
                  <ChevronRight className="h-4 w-4 text-tw-ink-muted" aria-hidden="true" />
                ) : null}
              </div>
            </div>
          </div>
        )

        if (interactive) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem?.(item)}
              className="block w-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
            >
              {content}
            </button>
          )
        }

        return <div key={item.id}>{content}</div>
      })}
    </div>
  )
}
