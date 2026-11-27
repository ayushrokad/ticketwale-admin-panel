import { AlertTriangle, CheckCircle2, Info, WifiOff } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StateBannerProps {
  tone: 'info' | 'warning' | 'error' | 'success' | 'offline'
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

const TONE_MAP = {
  info: {
    wrapper: 'border-sky-200 bg-sky-50/90 text-sky-950',
    icon: Info,
    iconColor: 'text-sky-700',
  },
  warning: {
    wrapper: 'border-amber-200 bg-amber-50/95 text-amber-950',
    icon: AlertTriangle,
    iconColor: 'text-amber-700',
  },
  error: {
    wrapper: 'border-red-200 bg-red-50 text-red-950',
    icon: AlertTriangle,
    iconColor: 'text-red-700',
  },
  success: {
    wrapper: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    icon: CheckCircle2,
    iconColor: 'text-emerald-700',
  },
  offline: {
    wrapper: 'border-neutral-300 bg-neutral-900 text-white',
    icon: WifiOff,
    iconColor: 'text-tw-lime',
  },
}

export function StateBanner({
  tone,
  title,
  description,
  action,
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
      <div className="flex items-start gap-3">
        <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', cfg.iconColor)} />
        <div className="space-y-0.5">
          <p className="text-xs font-semibold sm:text-sm">{title}</p>
          {description ? (
            <p className="text-xs opacity-85 leading-relaxed">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
