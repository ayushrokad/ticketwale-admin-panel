import { AlertTriangle, Database, Lock, RefreshCw, SearchX } from 'lucide-react';
import { MotionFeedback } from '../motion';
import { Button } from './Button';
import { StatusBadge } from './StatusBadge';

export function LoadingSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="skeleton-block"
          style={{ width: idx === lines - 1 ? '68%' : '100%' }}
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <MotionFeedback className="tw-recessed" style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
      <div style={{ display: 'inline-flex', color: 'var(--text-tertiary)', marginBottom: 'var(--space-2)' }}>
        <SearchX size={20} strokeWidth={1.5} aria-hidden="true" />
      </div>
      <div className="type-headline">{title}</div>
      <p className="type-footnote" style={{ marginTop: 'var(--space-1)' }}>{description}</p>
      {actionLabel && onAction && (
        <div style={{ marginTop: 'var(--space-3)' }}>
          <Button variant="tertiary" onClick={onAction}>{actionLabel}</Button>
        </div>
      )}
    </MotionFeedback>
  );
}

export function UnavailableState({
  title,
  reason,
  badgeLabel = 'Unavailable',
  badgeTone = 'neutral',
  onInspectSpec,
}: {
  title: string;
  reason: string;
  badgeLabel?: string;
  badgeTone?: 'orange' | 'warning' | 'info' | 'neutral';
  onInspectSpec?: () => void;
}) {
  return (
    <MotionFeedback className="tw-recessed" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }} className="type-callout">
          <Database size={16} strokeWidth={1.5} aria-hidden="true" />
          <strong style={{ color: 'var(--text-primary)' }}>{title}</strong>
        </span>
        <StatusBadge tone={badgeTone} label={badgeLabel} />
      </div>
      <p className="type-footnote">{reason}</p>
      {onInspectSpec && (
        <div>
          <button type="button" className="tw-link" style={{ background: 'none', border: 'none', padding: 0, fontFamily: 'inherit', fontSize: 'var(--type-footnote-size)' }} onClick={onInspectSpec}>
            View metric definition &amp; data rules
          </button>
        </div>
      )}
    </MotionFeedback>
  );
}

export function ErrorState({
  title = 'Unable to load records',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <MotionFeedback className="tw-recessed" role="alert" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--status-danger-text)' }}>
        <AlertTriangle size={16} strokeWidth={1.5} aria-hidden="true" />
        <span className="type-headline" style={{ color: 'var(--status-danger-text)' }}>{title}</span>
      </div>
      <p className="type-footnote">{message}</p>
      {onRetry && (
        <div>
          <Button variant="tertiary" onClick={onRetry}>
            <RefreshCw size={14} strokeWidth={1.5} aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}
    </MotionFeedback>
  );
}

export function PermissionDeniedState({
  resource,
  roleLabel,
}: {
  resource: string;
  roleLabel?: string;
}) {
  return (
    <section className="tw-card" style={{ maxWidth: 640, margin: 'var(--space-8) auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <Lock size={22} strokeWidth={1.5} style={{ color: 'var(--status-danger-text)' }} aria-hidden="true" />
        <div>
          <h1 className="type-title">Access Restricted</h1>
          <p className="type-callout">
            {roleLabel ? <>Role <strong>{roleLabel}</strong></> : 'Your active platform role'} does not have permission to access <strong>{resource}</strong>.
          </p>
        </div>
      </div>
      <p className="type-footnote">
        Contact your Super Admin to adjust role permissions under Roles &amp; Permissions. Server-side authorization enforces this boundary on live endpoints.
      </p>
    </section>
  );
}
