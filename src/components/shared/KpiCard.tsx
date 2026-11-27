import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface KpiCardProps {
  label: string
  value: string | number
  hint?: string
  icon: LucideIcon
  highlight?: boolean
  className?: string
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  highlight = false,
  className,
}: KpiCardProps) {
  return (
    <Card
      className={cn(
        'transition-colors hover:border-tw-border-strong',
        highlight && 'border-tw-lime-border',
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
        <div className="mt-3 flex items-baseline justify-between gap-2">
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
