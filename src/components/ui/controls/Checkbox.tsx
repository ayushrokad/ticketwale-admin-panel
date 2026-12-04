import React from 'react';
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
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
  return (
    <label className={`tw-checkbox-row ${disabled ? 'is-disabled' : ''} ${className}`.trim()} htmlFor={id}>
      <BaseCheckbox.Root
        id={id}
        checked={checked}
        indeterminate={indeterminate}
        disabled={disabled}
        aria-label={ariaLabel}
        onCheckedChange={(nextChecked) => onChange(nextChecked)}
        className={`tw-checkbox-box ${checked ? 'is-checked' : ''} ${indeterminate ? 'is-indeterminate' : ''}`.trim()}
      >
        <BaseCheckbox.Indicator keepMounted={false}>
          {indeterminate ? (
            <Minus size={12} strokeWidth={2.5} aria-hidden="true" />
          ) : checked ? (
            <Check size={12} strokeWidth={2.5} aria-hidden="true" />
          ) : null}
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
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
