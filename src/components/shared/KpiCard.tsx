import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface KpiCardProps {
  label: string
  value: string | number
  hint?: string
  icon: LucideIcon
  highlight?: boolean
  loading?: boolean
  className?: string
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  highlight = false,
  loading = false,
  className,
}: KpiCardProps) {
  if (loading) {
    return (
      <Card className={cn('p-5', className)}>
        <div className="animate-pulse space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="h-3 w-20 rounded bg-tw-subtle" />
            <div className="h-8.5 w-8.5 rounded-xl bg-tw-subtle" />
          </div>
          <div className="h-7 w-24 rounded bg-tw-subtle" />
        </div>
      </Card>
    )
  }

  return (
    <Card
      className={cn(
        highlight && 'border-tw-lime-border bg-tw-surface',
        className
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-tw-ink-muted">
            {label}
          </p>
          <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-tw-border bg-tw-canvas text-tw-ink">
            <Icon className="h-4 w-4 stroke-[2]" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <p className="tw-tabular text-2xl font-bold tracking-tight text-tw-ink sm:text-[28px]">
            {value}
          </p>
          {hint ? (
            <span className="text-[11px] font-medium text-tw-ink-muted">{hint}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
