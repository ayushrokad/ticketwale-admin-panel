import { SegmentedControl } from './controls/SegmentedControl';

export interface SubNavTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number | string;
}

export function SubNavTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel = 'Section navigation',
}: {
  tabs: SubNavTabItem<T>[];
  activeTab: T;
  onChange: (next: T) => void;
  ariaLabel?: string;
}) {
  return (
    <SegmentedControl
      value={activeTab}
      ariaLabel={ariaLabel}
      onChange={onChange}
      options={tabs.map((tab) => ({
        value: tab.id,
        label: tab.label,
        count: tab.count,
      }))}
    />
  );
}
