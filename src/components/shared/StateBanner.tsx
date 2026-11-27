import { AlertTriangle, CheckCircle2, Info, WifiOff, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StateBannerProps {
  tone: 'info' | 'warning' | 'error' | 'success' | 'offline'
  title: string
  description?: string
  action?: React.ReactNode
  onDismiss?: () => void
  className?: string
}

const TONE_MAP = {
  info: {
    wrapper: 'border-sky-200 bg-tw-info-soft text-sky-950',
    icon: Info,
    iconColor: 'text-tw-info',
  },
  warning: {
    wrapper: 'border-amber-200 bg-tw-warning-soft text-amber-950',
    icon: AlertTriangle,
    iconColor: 'text-tw-warning',
  },
  error: {
    wrapper: 'border-red-200 bg-tw-error-soft text-red-950',
    icon: AlertTriangle,
    iconColor: 'text-tw-error',
  },
  success: {
    wrapper: 'border-emerald-200 bg-tw-success-soft text-emerald-950',
    icon: CheckCircle2,
    iconColor: 'text-tw-success',
  },
  offline: {
    wrapper: 'border-white/15 bg-tw-charcoal text-white',
    icon: WifiOff,
    iconColor: 'text-tw-lime',
  },
}

export function StateBanner({
  tone,
  title,
  description,
  action,
  onDismiss,
  className,
}: StateBannerProps) {
  const cfg = TONE_MAP[tone]
  const Icon = cfg.icon
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between',
        cfg.wrapper,
        className
      )}
    >
      <div className="flex items-start gap-3 min-w-0">
        <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', cfg.iconColor)} aria-hidden="true" />
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs font-semibold sm:text-sm break-words">{title}</p>
          {description ? (
            <p className="text-xs opacity-85 leading-relaxed break-words">{description}</p>
          ) : null}
        </div>
      </div>
      {(action || onDismiss) ? (
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notice"
              className="rounded-lg p-1 opacity-75 hover:bg-black/5 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
