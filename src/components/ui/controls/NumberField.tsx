import React from 'react';

export interface NumberFieldProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: number;
  max?: number;
  allowDecimal?: boolean;
  allowNegative?: boolean;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  compact?: boolean;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

export function sanitizeNumericString(
  raw: string,
  { allowDecimal = true, allowNegative = false }: { allowDecimal?: boolean; allowNegative?: boolean } = {},
): string {
  let out = '';
  let seenDot = false;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch >= '0' && ch <= '9') {
      out += ch;
    } else if (allowDecimal && ch === '.' && !seenDot) {
      seenDot = true;
      out += out.length === 0 || out === '-' ? '0.' : '.';
    } else if (allowNegative && ch === '-' && out.length === 0) {
      out += '-';
    }
  }
  return out;
}

export function NumberField({
  id,
  value,
  onChange,
  placeholder = '0',
  min,
  max,
  allowDecimal = false,
  allowNegative = false,
  disabled = false,
  required = false,
  error = false,
  compact = false,
  prefix,
  suffix,
  ariaLabel,
  ariaDescribedBy,
  className = '',
}: NumberFieldProps) {
  const handleInput = (nextRaw: string) => {
    const cleaned = sanitizeNumericString(nextRaw, {
      allowDecimal,
      allowNegative: allowNegative || (min !== undefined && min < 0),
    });
    if (cleaned === '' || cleaned === '-') {
      onChange(cleaned);
      return;
    }
    const parsed = Number(cleaned);
    if (!Number.isNaN(parsed) && max !== undefined && parsed > max) {
      onChange(String(max));
      return;
    }
    onChange(cleaned);
  };

  const handleBlur = () => {
    if (value === '' || value === '-') return;
    const parsed = Number(value);
    if (Number.isNaN(parsed)) {
      onChange('');
      return;
    }
    if (min !== undefined && parsed < min) {
      onChange(String(min));
    } else if (max !== undefined && parsed > max) {
      onChange(String(max));
    }
  };

  return (
    <div
      className={`tw-ctrl-box is-text ${compact ? 'is-compact' : ''} ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''} ${className}`.trim()}
    >
      {prefix ? <span className="tw-ctrl-affix">{prefix}</span> : null}
      <input
        id={id}
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        className="tw-ctrl-input is-mono"
        value={value}
        onChange={(e) => handleInput(e.target.value)}
        onBlur={handleBlur}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        aria-label={ariaLabel}
        aria-invalid={error || undefined}
        aria-describedby={ariaDescribedBy}
      />
      {suffix ? <span className="tw-ctrl-affix">{suffix}</span> : null}
    </div>
  );
}
