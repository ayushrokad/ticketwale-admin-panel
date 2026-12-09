import React, { useId } from 'react';
import { Tabs } from '@base-ui/react/tabs';
import { MotionTabHighlight } from '../../motion';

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
  const tabGroupId = useId();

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
              {active && <MotionTabHighlight layoutId={`tw-tab-pill-${tabGroupId}`} />}
              <span style={{ position: 'relative', zIndex: 1, display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                {option.icon}
                <span>{option.label}</span>
                {option.count !== undefined ? (
                  <span className="tw-ctrl-count-badge">{option.count}</span>
                ) : null}
              </span>
            </Tabs.Tab>
          );
        })}
      </Tabs.List>
    </Tabs.Root>
  );
}
