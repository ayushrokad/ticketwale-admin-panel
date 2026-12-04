import { sanitizeNumericString } from './NumberField';

export interface CurrencyFieldProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  currencySymbol?: string;
  currencyCode?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  compact?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

export function CurrencyField({
  id,
  value,
  onChange,
  currencySymbol = '₹',
  currencyCode = 'INR',
  placeholder = '0.00',
  min = 0,
  max,
  disabled = false,
  required = false,
  error = false,
  compact = false,
  ariaLabel,
  ariaDescribedBy,
  className = '',
}: CurrencyFieldProps) {
  const handleChange = (nextRaw: string) => {
    const cleaned = sanitizeNumericString(nextRaw, { allowDecimal: true, allowNegative: min < 0 });
    const dotIdx = cleaned.indexOf('.');
    const capped = dotIdx >= 0 ? `${cleaned.slice(0, dotIdx)}.${cleaned.slice(dotIdx + 1, dotIdx + 3)}` : cleaned;
    if (capped === '') {
      onChange('');
      return;
    }
    const parsed = Number(capped);
    if (!Number.isNaN(parsed) && max !== undefined && parsed > max) {
      onChange(String(max));
      return;
    }
    onChange(capped);
  };

  return (
    <div
      className={`tw-ctrl-box is-text ${compact ? 'is-compact' : ''} ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''} ${className}`.trim()}
    >
      <span className="tw-ctrl-affix">{currencySymbol}</span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        className="tw-ctrl-input is-mono"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        aria-label={ariaLabel}
        aria-invalid={error || undefined}
        aria-describedby={ariaDescribedBy}
      />
      {currencyCode ? <span className="tw-ctrl-affix">{currencyCode}</span> : null}
    </div>
  );
}
