import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import { Button } from './Button';

interface PageHeaderProps {
  breadcrumbs: Array<{ label: string; to?: string }>;
  title: string;
  subtitle: string;
  lastUpdated?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  secondaryActions?: React.ReactNode;
  primaryAction?: React.ReactNode;
}

/**
 * Shared page header enforcing:
 * - Breadcrumb + Large Title + business purpose
 * - Last updated timestamp + Refresh action
 * - Strictly ONE Option B primary action per view
 */
export function PageHeader({
  breadcrumbs,
  title,
  subtitle,
  lastUpdated,
  onRefresh,
  refreshing = false,
  secondaryActions,
  primaryAction,
}: PageHeaderProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
      <Breadcrumbs items={breadcrumbs} />
      <header className="page-header">
        <div>
          <h1 className="type-large-title">{title}</h1>
          <p className="type-callout" style={{ marginTop: 'var(--space-1)' }}>{subtitle}</p>
        </div>

        <div className="page-header-actions">
          {lastUpdated && (
            <span className="type-footnote tabular">Last updated: {lastUpdated}</span>
          )}
          {onRefresh && (
            <Button variant="tertiary" onClick={onRefresh} disabled={refreshing}>
              <RefreshCw size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
            </Button>
          )}
          {secondaryActions}
          {primaryAction}
        </div>
      </header>
    </div>
  );
}
