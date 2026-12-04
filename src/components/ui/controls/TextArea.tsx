export interface TextAreaProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  maxLength?: number;
  showCount?: boolean;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  className?: string;
}

export function TextArea({
  id,
  value,
  onChange,
  placeholder,
  rows = 3,
  disabled = false,
  required = false,
  error = false,
  maxLength,
  showCount = false,
  ariaLabel,
  ariaDescribedBy,
  className = '',
}: TextAreaProps) {
  return (
    <div className="tw-ctrl-wrap">
      <textarea
        id={id}
        className={`tw-ctrl-textarea ${error ? 'is-error' : ''} ${className}`.trim()}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        maxLength={maxLength}
        aria-label={ariaLabel}
        aria-invalid={error || undefined}
        aria-describedby={ariaDescribedBy}
      />
      {showCount && maxLength ? (
        <div
          className="type-caption"
          style={{ color: 'var(--text-tertiary)', textAlign: 'right', marginTop: 'var(--space-1)' }}
        >
          {value.length} / {maxLength}
        </div>
      ) : null}
    </div>
  );
}
