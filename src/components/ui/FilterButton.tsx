import { SlidersHorizontal } from 'lucide-react';

export interface FilterButtonProps {
  activeCount: number;
  expanded?: boolean;
  onClick: () => void;
  label?: string;
  ariaControls?: string;
  className?: string;
}

export function FilterButton({
  activeCount,
  expanded = false,
  onClick,
  label = 'Filters',
  ariaControls,
  className = '',
}: FilterButtonProps) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={ariaControls}
      onClick={onClick}
      className={`filter-btn ${activeCount > 0 ? 'has-active' : ''} ${className}`.trim()}
    >
      <SlidersHorizontal size={15} aria-hidden="true" />
      <span>{label}</span>
      {activeCount > 0 ? (
        <span className="filter-btn-count" aria-label={`${activeCount} active filters`}>
          {activeCount}
        </span>
      ) : null}
    </button>
  );
}
