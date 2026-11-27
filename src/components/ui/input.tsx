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

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, ...props }, ref) => (
    <input
      type={type}
      aria-invalid={error || props['aria-invalid'] || undefined}
      className={cn(
        'flex h-10 w-full rounded-xl border border-tw-border bg-tw-surface px-3.5 py-2 text-sm text-tw-ink placeholder:text-neutral-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal focus-visible:border-tw-charcoal disabled:cursor-not-allowed disabled:bg-tw-subtle disabled:opacity-60',
        error && 'border-tw-error focus-visible:ring-tw-error',
        className
      )}
      ref={ref}
      {...props}
    />
  )
)
Input.displayName = 'Input'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => (
    <textarea
      aria-invalid={error || props['aria-invalid'] || undefined}
      className={cn(
        'flex min-h-[88px] w-full rounded-xl border border-tw-border bg-tw-surface px-3.5 py-2.5 text-sm text-tw-ink placeholder:text-neutral-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal focus-visible:border-tw-charcoal disabled:cursor-not-allowed disabled:bg-tw-subtle disabled:opacity-60',
        error && 'border-tw-error focus-visible:ring-tw-error',
        className
      )}
      ref={ref}
      {...props}
    />
  )
)
Textarea.displayName = 'Textarea'
