import { Radio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';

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
    <BaseRadioGroup
      id={id}
      value={value}
      aria-label={ariaLabel}
      onValueChange={(next) => {
        if (typeof next === 'string') {
          onChange(next as T);
        }
      }}
      className={`tw-radio-group ${orientation === 'horizontal' ? 'is-horizontal' : ''} ${className}`.trim()}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <Radio.Root
            key={opt.value}
            value={opt.value}
            disabled={opt.disabled}
            className={`tw-radio-option ${selected ? 'is-selected' : ''} ${opt.disabled ? 'is-disabled' : ''}`.trim()}
            style={{ textAlign: 'left', fontFamily: 'inherit', color: 'var(--text-primary)' }}
          >
            <span className="tw-radio-circle" aria-hidden="true">
              <Radio.Indicator className="tw-radio-dot" />
            </span>
            <span className="tw-flex-col tw-gap-1">
              <span className="type-callout">{opt.label}</span>
              {opt.description ? (
                <span className="type-caption" style={{ color: 'var(--text-secondary)' }}>
                  {opt.description}
                </span>
              ) : null}
            </span>
          </Radio.Root>
        );
      })}
    </BaseRadioGroup>
  );
}
