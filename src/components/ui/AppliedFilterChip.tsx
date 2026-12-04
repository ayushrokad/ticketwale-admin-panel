import { X } from 'lucide-react';

export interface AppliedFilterChipProps {
  label: string;
  value: string;
  onRemove: () => void;
}

export function AppliedFilterChip({ label, value, onRemove }: AppliedFilterChipProps) {
  return (
    <span className="applied-chip">
      <span className="applied-chip-key">{label}:</span>
      <span>{value}</span>
      <button
        type="button"
        className="applied-chip-remove"
        aria-label={`Remove ${label} filter (${value})`}
        onClick={onRemove}
      >
        <X size={12} aria-hidden="true" />
      </button>
    </span>
  );
}
