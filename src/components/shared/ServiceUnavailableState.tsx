import type { LucideIcon } from 'lucide-react'
import {
  ArrowLeft,
  Bell,
  History,
  Keyboard,
  QrCode,
  Receipt,
  RefreshCw,
  Ticket,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export type UnavailableFeatureVariant =
  | 'orders'
  | 'ticket_details'
  | 'booking_details'
  | 'scan_history'
  | 'manual_verification'
  | 'notifications'
  | 'scanner'

const VARIANT_META: Record<
  UnavailableFeatureVariant,
  { icon: LucideIcon; heading: string; description: string }
> = {
  orders: {
    icon: Receipt,
    heading: 'Orders Not Available Yet',
    description:
      'Live customer order synchronization is not connected for this workspace yet. Try refreshing or check back shortly.',
  },
  ticket_details: {
    icon: Ticket,
    heading: 'Ticket Information Unavailable',
    description:
      'Detailed ticket pass lookup could not be loaded from the venue server right now.',
  },
  booking_details: {
    icon: Receipt,
    heading: 'Booking Breakdown Unavailable',
    description: 'Detailed itemized booking information is currently unavailable.',
  },
  scan_history: {
    icon: History,
    heading: 'No Verified Check-In Logs Yet',
    description:
      'Gate check-in activity appears here automatically once tickets are scanned and confirmed by the venue server.',
  },
  manual_verification: {
    icon: Keyboard,
    heading: 'Verification Service Unavailable',
    description:
      'Ticket lookup is waiting for a live connection to the venue verification server before admissions can be confirmed.',
  },
  notifications: {
    icon: Bell,
    heading: 'No Server Alerts Available',
    description: 'Activity alerts will appear here when your workspace connects to live updates.',
  },
  scanner: {
    icon: QrCode,
    heading: 'Ticket Verification Service Offline',
    description:
      'Raw QR codes can be inspected, but entry confirmation stays disabled until live ticket verification responds.',
  },
}

interface ServiceUnavailableStateProps {
  variant: UnavailableFeatureVariant
  customHeading?: string
  customDescription?: string
  retrying?: boolean
  onBack?: () => void
  onRetry?: () => void
}

/**
 * Friendly empty/unavailable component replacing developer-centric jargon across modules.
 */
export function ServiceUnavailableState({
  variant,
  customHeading,
  customDescription,
  retrying = false,
  onBack,
  onRetry,
}: ServiceUnavailableStateProps) {
  const meta = VARIANT_META[variant]
  const Icon = meta.icon

  return (
    <Card className="border-tw-border">
      <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-tw-canvas border border-tw-border text-tw-ink">
          <Icon className="h-6 w-6" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h3 className="text-base font-bold text-tw-ink break-words">
            {customHeading ?? meta.heading}
          </h3>
          <p className="text-xs leading-relaxed text-tw-ink-muted break-words">
            {customDescription ?? meta.description}
          </p>
        </div>
        {(onBack || onRetry) && (
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {onBack && (
              <Button type="button" variant="secondary" size="sm" onClick={onBack}>
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            )}
            {onRetry && (
              <Button type="button" size="sm" loading={retrying} onClick={onRetry}>
                {!retrying ? <RefreshCw className="h-3.5 w-3.5" /> : null}
                {retrying ? 'Retrying...' : 'Retry'}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
