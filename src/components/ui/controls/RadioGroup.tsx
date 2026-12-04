export interface RadioOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps<T extends string> {
  id?: string;
  value: T;
  options: RadioOption<T>[];
  onChange: (value: T) => void;
  orientation?: 'vertical' | 'horizontal';
  ariaLabel?: string;
  className?: string;
}

export function RadioGroup<T extends string>({
  id,
  value,
  options,
  onChange,
  orientation = 'vertical',
  ariaLabel,
  className = '',
}: RadioGroupProps<T>) {
  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={ariaLabel}
      className={`tw-radio-group ${orientation === 'horizontal' ? 'is-horizontal' : ''} ${className}`.trim()}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={`tw-radio-option ${selected ? 'is-selected' : ''} ${opt.disabled ? 'is-disabled' : ''}`.trim()}
            style={{ textAlign: 'left', fontFamily: 'inherit', color: 'var(--text-primary)' }}
          >
            <span className="tw-radio-circle" aria-hidden="true">
              {selected ? <span className="tw-radio-dot" /> : null}
            </span>
            <span className="tw-flex-col tw-gap-1">
              <span className="type-callout">{opt.label}</span>
              {opt.description ? (
                <span className="type-caption" style={{ color: 'var(--text-secondary)' }}>
                  {opt.description}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
