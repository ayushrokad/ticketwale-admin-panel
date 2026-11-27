import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors',
  {
    variants: {
      variant: {
        lime: 'border-tw-lime-border bg-tw-lime text-tw-ink uppercase',
        published: 'border-emerald-200 bg-emerald-50 text-emerald-700 uppercase',
        draft: 'border-amber-200 bg-amber-50 text-amber-800 uppercase',
        info: 'border-sky-200 bg-sky-50 text-sky-700',
        neutral: 'border-tw-border bg-tw-subtle text-tw-ink-muted',
        danger: 'border-red-200 bg-red-50 text-red-700',
        preview: 'border-amber-300 bg-amber-50 text-amber-900',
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
