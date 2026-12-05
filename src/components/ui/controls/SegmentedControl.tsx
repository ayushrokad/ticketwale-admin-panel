import type React from 'react';
import { Tabs } from '@base-ui/react/tabs';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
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
    <Tabs.Root
      value={value}
      onValueChange={(next) => {
        if (typeof next === 'string') {
          onChange(next as T);
        }
      }}
    >
      <Tabs.List aria-label={ariaLabel} className={`tw-ctrl-segmented ${className}`.trim()}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Tabs.Tab
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className={`tw-ctrl-seg-btn ${active ? 'is-active' : ''}`.trim()}
            >
              {option.icon}
              <span>{option.label}</span>
              {option.count !== undefined ? (
                <span className="tw-ctrl-count-badge">{option.count}</span>
              ) : null}
            </Tabs.Tab>
          );
        })}
      </Tabs.List>
    </Tabs.Root>
  );
}
