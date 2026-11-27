import ticketwaleLogoDarkImg from '@/assets/ticketwale-logo-dark.png'
import ticketwaleLogoImg from '@/assets/ticketwale-logo.png'
import ticketwaleMarkImg from '@/assets/ticketwale-mark.png'
import { cn } from '@/lib/utils'

/**
 * Standalone Ticketwale Emblem Mark (Curved Folded Admission Ticket).
 */
export function TicketwaleMark({
  className,
  alt = 'Ticketwale',
}: {
  className?: string
  alt?: string
}) {
  return (
    <img
      src={ticketwaleMarkImg}
      alt={alt}
      className={cn('h-8 w-8 shrink-0 object-contain', className)}
      loading="eager"
      decoding="async"
    />
  )
}

/**
 * Full Ticketwale Wordmark + Emblem Logo.
 *
 * Supports `variant="light"` (for dark graphite backgrounds like the sidebar)
 * and `variant="dark"` (for light surfaces like login cards and modal headers).
 */
export function TicketwaleLogo({
  className,
  variant = 'auto',
  showTagline = false,
  alt = 'Ticketwale',
}: {
  className?: string
  variant?: 'light' | 'dark' | 'auto'
  showTagline?: boolean
  alt?: string
}) {
  const imgSrc = variant === 'dark' ? ticketwaleLogoDarkImg : ticketwaleLogoImg

  return (
    <div className={cn('inline-flex flex-col items-center select-none', className)}>
      <img
        src={imgSrc}
        alt={alt}
        className="h-7.5 w-auto object-contain"
        loading="eager"
        decoding="async"
      />
      {showTagline && (
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-tw-ink-muted">
          Operations
        </span>
      )}
    </div>
  )
}
