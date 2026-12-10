import React from 'react';
import { Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { interactiveTap, motionTransitions } from '../motion';

export type ButtonVariant =
  | 'primary'
  | 'neutral'
  | 'secondary'
  | 'tertiary'
  | 'destructive'
  | 'destructive-outline';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  loading?: boolean;
  tooltip?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'tertiary',
    size = 'md',
    iconOnly = false,
    loading = false,
    tooltip,
    className = '',
    disabled,
    children,
    ...rest
  },
  ref
) {
  const prefersReduced = useReducedMotion();
  const isDisabled = Boolean(disabled || loading);

  const variantClass =
    variant === 'primary'
      ? 'tw-btn-primary'
      : variant === 'neutral' || variant === 'secondary'
        ? 'tw-btn-neutral'
        : variant === 'destructive'
          ? 'tw-btn-destructive'
          : variant === 'destructive-outline'
            ? 'tw-btn-destructive-outline'
            : 'tw-btn-tertiary';

  const sizeClass = size === 'sm' ? 'tw-btn-sm' : '';

  return (
    <motion.button
      ref={ref}
      type={rest.type ?? 'button'}
      className={`tw-btn ${variantClass} ${sizeClass} ${iconOnly ? 'tw-btn-icon' : ''} ${className}`.trim()}
      data-tooltip={tooltip}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileTap={!isDisabled && !prefersReduced ? interactiveTap : undefined}
      transition={motionTransitions.instant}
      {...(rest as Record<string, unknown>)}
    >
      {loading ? <Loader2 size={14} strokeWidth={1.75} className="tw-spin" aria-hidden="true" /> : null}
      {children}
    </motion.button>
  );
});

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

export function DestructiveOutlineButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button {...props} variant="destructive-outline" />;
}

export function IconButton(props: Omit<ButtonProps, 'iconOnly'>) {
  return <Button {...props} iconOnly />;
}
