import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'neutral' | 'secondary' | 'tertiary' | 'destructive';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  loading?: boolean;
  tooltip?: string;
}

export function Button({
  variant = 'tertiary',
  size = 'md',
  iconOnly = false,
  loading = false,
  tooltip,
  className = '',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  const variantClass =
    variant === 'primary'
      ? 'tw-btn-primary'
      : variant === 'neutral' || variant === 'secondary'
      ? 'tw-btn-neutral'
      : variant === 'destructive'
      ? 'tw-btn-destructive'
      : 'tw-btn-tertiary';

  const sizeClass = size === 'sm' ? 'tw-btn-sm' : '';

  return (
    <button
      type={rest.type ?? 'button'}
      className={`tw-btn ${variantClass} ${sizeClass} ${iconOnly ? 'tw-btn-icon' : ''} ${className}`.trim()}
      data-tooltip={tooltip}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 size={14} strokeWidth={1.75} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function PrimaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="primary" />;
}

export function SecondaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="secondary" />;
}

export function TertiaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="tertiary" />;
}

export function DestructiveButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="destructive" />;
}

export function IconButton(props: Omit<ButtonProps, 'iconOnly'>) {
  return <Button {...props} iconOnly />;
}
