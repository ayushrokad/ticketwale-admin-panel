import * as React from 'react'
import { cn } from '@/lib/utils'

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn('block text-xs font-semibold text-tw-ink mb-1.5', className)}
    {...props}
  />
))
Label.displayName = 'Label'

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={cn(
      'flex h-10 w-full rounded-xl border border-tw-border bg-white px-3.5 py-2 text-sm text-tw-ink placeholder:text-neutral-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-lime focus-visible:border-tw-charcoal disabled:cursor-not-allowed disabled:bg-tw-subtle disabled:opacity-60',
      className
    )}
    ref={ref}
    {...props}
  />
))
Input.displayName = 'Input'

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    className={cn(
      'flex min-h-[88px] w-full rounded-xl border border-tw-border bg-white px-3.5 py-2.5 text-sm text-tw-ink placeholder:text-neutral-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-lime focus-visible:border-tw-charcoal disabled:cursor-not-allowed disabled:bg-tw-subtle disabled:opacity-60',
      className
    )}
    ref={ref}
    {...props}
  />
))
Textarea.displayName = 'Textarea'
