import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors',
  {
    variants: {
      variant: {
        lime: 'border-tw-lime-border bg-tw-lime text-tw-ink uppercase',
        published: 'border-emerald-200 bg-tw-success-soft text-tw-success uppercase',
        success: 'border-emerald-200 bg-tw-success-soft text-tw-success',
        draft: 'border-amber-200 bg-tw-warning-soft text-tw-warning uppercase',
        warning: 'border-amber-200 bg-tw-warning-soft text-tw-warning',
        info: 'border-sky-200 bg-tw-info-soft text-tw-info',
        neutral: 'border-tw-border bg-tw-subtle text-tw-ink-muted',
        danger: 'border-red-200 bg-tw-error-soft text-tw-error uppercase',
        preview: 'border-amber-300 bg-tw-warning-soft text-amber-900',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
