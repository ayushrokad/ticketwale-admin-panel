import { LayoutGrid, Table2 } from 'lucide-react';
import type { CollectionViewMode } from '../../hooks/useViewMode';
import { SegmentedControl } from './controls/SegmentedControl';

interface ViewModeToggleProps {
  value: CollectionViewMode;
  onChange: (next: CollectionViewMode) => void;
  ariaLabel?: string;
}

export function ViewModeToggle({
  value,
  onChange,
  ariaLabel = 'Record view mode',
}: ViewModeToggleProps) {
  return (
    <SegmentedControl<CollectionViewMode>
      value={value}
      onChange={onChange}
      ariaLabel={ariaLabel}
      options={[
        {
          value: 'table',
          label: 'Table',
          icon: <Table2 size={14} strokeWidth={1.5} aria-hidden="true" />,
        },
        {
          value: 'card',
          label: 'Cards',
          icon: <LayoutGrid size={14} strokeWidth={1.5} aria-hidden="true" />,
        },
      ]}
    />
  );
}
