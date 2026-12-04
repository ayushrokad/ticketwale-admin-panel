export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number | string;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel = 'Segmented control',
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={`tw-ctrl-segmented ${className}`.trim()}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={`tw-ctrl-seg-btn ${active ? 'is-active' : ''}`.trim()}
          >
            <span>{option.label}</span>
            {option.count !== undefined ? (
              <span className="tw-ctrl-count-badge">{option.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
