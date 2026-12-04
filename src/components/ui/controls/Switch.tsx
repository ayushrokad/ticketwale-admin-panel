import React from 'react';
import { Switch as BaseSwitch } from '@base-ui/react/switch';

export interface SwitchProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function Switch({
  id,
  checked,
  onChange,
  label,
  description,
  disabled = false,
  ariaLabel,
  className = '',
}: SwitchProps) {
  return (
    <BaseSwitch.Root
      id={id}
      checked={checked}
      disabled={disabled}
      aria-label={ariaLabel ?? (typeof label === 'string' ? label : undefined)}
      onCheckedChange={(nextChecked) => onChange(nextChecked)}
      className={`tw-switch-btn ${className}`.trim()}
    >
      {label || description ? (
        <span className="tw-flex-col tw-gap-1">
          {label ? <span className="type-callout">{label}</span> : null}
          {description ? (
            <span className="type-caption" style={{ color: 'var(--text-secondary)' }}>
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
      <span className={`tw-switch-track ${checked ? 'is-on' : ''}`.trim()} aria-hidden="true">
        <BaseSwitch.Thumb className="tw-switch-thumb" />
      </span>
    </BaseSwitch.Root>
  );
}
