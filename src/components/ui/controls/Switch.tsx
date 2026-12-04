import React from 'react';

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
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel ?? (typeof label === 'string' ? label : undefined)}
      disabled={disabled}
      onClick={() => onChange(!checked)}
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
        <span className="tw-switch-thumb" />
      </span>
    </button>
  );
}
