import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cardEntranceVariants, interactiveHover, interactiveTap } from '../motion';
import { Checkbox } from './controls/Checkbox';

export interface RecordCardField {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  tabular?: boolean;
  fullWidth?: boolean;
}

interface RecordCardProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  leading?: React.ReactNode;
  badges?: React.ReactNode;
  fields: RecordCardField[];
  footerMeta?: React.ReactNode;
  actions?: React.ReactNode;
  onClick?: () => void;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  selectAriaLabel?: string;
}

/**
 * Shared structured record card used across all Card View tabs.
 * Preserves full record fidelity (title, identifier, statuses, metrics, secondary metadata, and actions).
 */
export function RecordCard({
  title,
  subtitle,
  leading,
  badges,
  fields,
  footerMeta,
  actions,
  onClick,
  selectable = false,
  selected = false,
  onToggleSelect,
  selectAriaLabel = 'Select record',
}: RecordCardProps) {
  const isClickable = Boolean(onClick);
  const prefersReduced = useReducedMotion();

  return (
    <motion.article
      variants={prefersReduced ? undefined : cardEntranceVariants}
      initial={prefersReduced ? undefined : 'initial'}
      animate={prefersReduced ? undefined : 'animate'}
      whileHover={isClickable && !prefersReduced ? interactiveHover : undefined}
      whileTap={isClickable && !prefersReduced ? interactiveTap : undefined}
      className={[
        'tw-record-card',
        isClickable ? 'is-clickable' : '',
        selected ? 'is-selected' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      tabIndex={isClickable ? 0 : undefined}
      onClick={
        onClick
          ? (e) => {
              if ((e.target as HTMLElement).closest('button, a, input, [role="checkbox"]')) return;
              onClick();
            }
          : undefined
      }
      onKeyDown={
        onClick
          ? (e) => {
              if (
                (e.key === 'Enter' || e.key === ' ') &&
                !(e.target as HTMLElement).closest('button, a, input, [role="checkbox"]')
              ) {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="tw-record-card-header">
        <div className="tw-record-card-identity">
          {selectable && (
            <div onClick={(e) => e.stopPropagation()} style={{ paddingTop: 2 }}>
              <Checkbox
                checked={selected}
                onChange={() => onToggleSelect?.()}
                ariaLabel={selectAriaLabel}
              />
            </div>
          )}
          {leading}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="tw-record-card-title">{title}</div>
            {subtitle && <div className="type-footnote tw-record-card-subtitle">{subtitle}</div>}
          </div>
        </div>
        {badges && <div className="tw-record-card-badges">{badges}</div>}
      </div>

      {fields.length > 0 && (
        <dl className="tw-record-card-fields">
          {fields.map((f, idx) => (
            <div
              key={`${f.label}-${idx}`}
              className={`tw-record-card-field ${f.fullWidth ? 'is-full' : ''}`.trim()}
            >
              <dt className="type-caption">{f.label}</dt>
              <dd
                className={[
                  'type-callout',
                  'tw-record-card-field-val',
                  f.mono ? 'mono' : '',
                  f.tabular ? 'tabular' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {(footerMeta || actions) && (
        <div className="tw-record-card-footer">
          <div className="type-footnote tw-record-card-footer-meta">{footerMeta}</div>
          {actions && (
            <div className="tw-record-card-actions" onClick={(e) => e.stopPropagation()}>
              {actions}
            </div>
          )}
        </div>
      )}
    </motion.article>
  );
}
