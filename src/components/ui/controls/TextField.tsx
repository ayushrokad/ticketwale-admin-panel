import React from 'react';
import { X } from 'lucide-react';

export interface TextFieldProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'email' | 'password' | 'url' | 'tel';
  disabled?: boolean;
  required?: boolean;
  readOnly?: boolean;
  error?: boolean;
  clearable?: boolean;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  compact?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  name?: string;
  autoComplete?: string;
  maxLength?: number;
  className?: string;
}

export function TextField({
  id,
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled = false,
  required = false,
  readOnly = false,
  error = false,
  clearable = false,
  prefix,
  suffix,
  compact = false,
  ariaLabel,
  ariaDescribedBy,
  name,
  autoComplete,
  maxLength,
  className = '',
}: TextFieldProps) {
  const showClear = clearable && value.length > 0 && !disabled && !readOnly;

  return (
    <div
      className={`tw-ctrl-box is-text ${compact ? 'is-compact' : ''} ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''} ${className}`.trim()}
    >
      {prefix ? <span className="tw-ctrl-affix">{prefix}</span> : null}
      <input
        id={id}
        name={name}
        type={type}
        className="tw-ctrl-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        readOnly={readOnly}
        autoComplete={autoComplete}
        maxLength={maxLength}
        aria-label={ariaLabel}
        aria-invalid={error || undefined}
        aria-describedby={ariaDescribedBy}
      />
      {showClear ? (
        <button
          type="button"
          className="tw-ctrl-clear-btn"
          aria-label="Clear input"
          onClick={() => onChange('')}
        >
          <X size={13} aria-hidden="true" />
        </button>
      ) : null}
      {suffix ? <span className="tw-ctrl-affix">{suffix}</span> : null}
    </div>
  );
}
