import React, { useEffect, useRef } from 'react';
import { Check, Minus } from 'lucide-react';

export interface CheckboxProps {
  id?: string;
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function Checkbox({
  id,
  checked,
  indeterminate = false,
  onChange,
  label,
  description,
  disabled = false,
  ariaLabel,
  className = '',
}: CheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <label className={`tw-checkbox-row ${disabled ? 'is-disabled' : ''} ${className}`.trim()} htmlFor={id}>
      <input
        ref={inputRef}
        id={id}
        type="checkbox"
        className="tw-checkbox-native"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        className={`tw-checkbox-box ${checked ? 'is-checked' : ''} ${indeterminate ? 'is-indeterminate' : ''}`.trim()}
        aria-hidden="true"
      >
        {indeterminate ? (
          <Minus size={12} strokeWidth={2.5} />
        ) : checked ? (
          <Check size={12} strokeWidth={2.5} />
        ) : null}
      </span>
      {label || description ? (
        <span className="tw-flex-col tw-gap-1">
          {label ? <span>{label}</span> : null}
          {description ? (
            <span className="type-caption" style={{ color: 'var(--text-secondary)' }}>
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
}
