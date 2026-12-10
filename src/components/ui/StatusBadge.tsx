export type { StatusTone } from '../../constants/statusColors';
import type { StatusTone } from '../../constants/statusColors';

interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
}

/**
 * Borderless status pill with distinct non-color shape marker.
 * Uses semantic tokens defined in src/constants/statusColors.ts & design-system/tokens.css.
 */
export function StatusBadge({ tone, label }: StatusBadgeProps) {
  return (
    <span className={`tw-pill tw-pill-${tone}`}>
      <span className="tw-pill-marker" aria-hidden="true">
        {tone === 'danger' ? (
          <svg width="8" height="8" viewBox="0 0 8 8">
            <polygon points="4,0 8,4 4,8 0,4" fill="currentColor" />
          </svg>
        ) : tone === 'orange' ? (
          <svg width="8" height="8" viewBox="0 0 8 8">
            <polygon points="4,0.8 7.5,7 0.5,7" fill="currentColor" />
          </svg>
        ) : tone === 'warning' ? (
          <svg width="8" height="8" viewBox="0 0 8 8">
            <circle cx="4" cy="4" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        ) : tone === 'teal' ? (
          <svg width="8" height="8" viewBox="0 0 8 8">
            <circle cx="4" cy="4" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="4" cy="4" r="1.6" fill="currentColor" />
          </svg>
        ) : tone === 'neutral' ? (
          <svg width="8" height="8" viewBox="0 0 8 8">
            <rect x="1" y="3" width="6" height="2" rx="1" fill="currentColor" />
          </svg>
        ) : (
          <svg width="8" height="8" viewBox="0 0 8 8">
            <circle cx="4" cy="4" r="3.6" fill="currentColor" />
          </svg>
        )}
      </span>
      <span>{label}</span>
    </span>
  );
}
