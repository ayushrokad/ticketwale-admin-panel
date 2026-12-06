import { useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { FilterBar } from '@/components/ui/FilterBar';
import { LoadingSkeleton } from '@/components/ui/StateViews';
import { useToast } from '@/components/ui/Toast';
import { DashboardBottomPanels } from '@/features/dashboard/components/DashboardBottomPanels';
import { ExecutiveKpiSection } from '@/features/dashboard/components/ExecutiveKpiSection';
import { MetricDefinitionDrawer } from '@/features/dashboard/components/MetricDefinitionDrawer';
import { OperationalSnapshotPanel } from '@/features/dashboard/components/OperationalSnapshotPanel';
import { PerformanceTrendSection } from '@/features/dashboard/components/PerformanceTrendSection';
import { useDashboardData } from '@/features/dashboard/hooks/useDashboardData';
import { exportRowsToCsv } from '@/utils/exportCsv';

export function DashboardPage({
  apiBaseUrlOverride,
  fetchImpl,
}: {
  apiBaseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { pushToast } = useToast();
  const [activeMetricId, setActiveMetricId] = useState<string | null>(null);
  const {
    filters,
    setFilters,
    resetFilters,
    snapshot,
    loading,
    load,
    canSeeMoney,
    canExport,
    trendMetric,
    setTrendMetric,
    filterQueryString,
    primaryKpis,
    secondaryKpis,
    attentionItems,
    topEvents,
    recentActivityRows,
  } = useDashboardData({ apiBaseUrlOverride, fetchImpl });

  function handleExportCsv() {
    if (!canExport) return;
    exportRowsToCsv(
      `ticketwale-dashboard-${filters.datePreset}.csv`,
      ['Metric', 'Value', 'Status', 'Freshness'],
      [...primaryKpis, ...secondaryKpis].map((k) => [
        k.label,
        k.valueDisplay ?? k.errorMessage ?? '—',
        k.status,
        k.freshness,
      ]),
      [
        ['Date Range', filters.datePreset],
        ['Collection Model', filters.collectionModel],
        ['Display Currency', filters.currency],
      ]
    );
    pushToast({
      tone: 'success',
      title: 'Dashboard snapshot exported',
      description: `Currency: ${filters.currency} · Range: ${filters.datePreset}`,
    });
  }

  return (
    <div className="tab-content-stack">
      <Breadcrumbs items={[{ label: 'Overview', to: '/dashboard' }, { label: 'Main Dashboard' }]} />

      <header className="page-header">
        <div>
          <h1 className="type-large-title">Main Dashboard</h1>
          <p className="type-callout" style={{ marginTop: 'var(--space-1)' }}>
            Executive platform overview and operational snapshot across Ticketwale.
          </p>
        </div>

        <div className="page-header-actions">
          <span className="type-footnote tabular">
            Last updated: {snapshot.lastUpdated}
          </span>

          {canExport ? (
            <>
              <Button variant="tertiary" onClick={() => void load()}>
                <RefreshCw size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Refresh</span>
              </Button>
              <Button variant="primary" onClick={handleExportCsv}>
                <Download size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Export Snapshot</span>
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => void load()}>
              <RefreshCw size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          )}
        </div>
      </header>

      <FilterBar
        filters={filters}
        options={snapshot.filterOptions}
        onChange={setFilters}
        onReset={resetFilters}
      />

      {loading ? (
        <div className="kpi-grid-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="tw-card">
              <LoadingSkeleton lines={3} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <ExecutiveKpiSection
            primaryKpis={primaryKpis}
            secondaryKpis={secondaryKpis}
            filterQueryString={filterQueryString}
            onOpenDefinition={setActiveMetricId}
          />

          <section className="grid-split-8-4 dash-hero-split" aria-label="Platform Performance and Operational Snapshot">
            <PerformanceTrendSection
              snapshot={snapshot}
              currency={filters.currency}
              canSeeMoney={canSeeMoney}
              trendMetric={trendMetric}
              onChangeMetric={setTrendMetric}
              onRetry={() => void load()}
              onInspectSpec={setActiveMetricId}
            />

            <OperationalSnapshotPanel
              snapshot={snapshot}
              attentionItems={attentionItems}
              filterQueryString={filterQueryString}
              onRetry={() => void load()}
              onInspectCheckinsSpec={() => setActiveMetricId('todays_checkins')}
            />
          </section>

          <DashboardBottomPanels
            snapshot={snapshot}
            topEvents={topEvents}
            recentActivityRows={recentActivityRows}
            filterQueryString={filterQueryString}
            onRetry={() => void load()}
          />
        </>
      )}

      <MetricDefinitionDrawer
        metricId={activeMetricId}
        onClose={() => setActiveMetricId(null)}
      />
    </div>
  );
}
