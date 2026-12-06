import { useMemo } from 'react';
import { PlatformTrendChart, type TrendMetricKey } from '@/charts/PlatformTrendChart';
import { ChartCard } from '@/components/ui/ChartCard';
import { SegmentedControl } from '@/components/ui/controls/SegmentedControl';
import type { CurrencyCode, DashboardSnapshot } from '@/types/dashboard';
import { formatCurrency, formatNumber } from '@/utils/formatters';

export function PerformanceTrendSection({
  snapshot,
  currency,
  canSeeMoney,
  trendMetric,
  onChangeMetric,
  onRetry,
  onInspectSpec,
}: {
  snapshot: DashboardSnapshot;
  currency: CurrencyCode;
  canSeeMoney: boolean;
  trendMetric: TrendMetricKey;
  onChangeMetric: (next: TrendMetricKey) => void;
  onRetry: () => void;
  onInspectSpec: (specId: string) => void;
}) {
  const seriesPoints = snapshot.financialSeriesState.points;

  const trendSummary = useMemo(() => {
    const valid = seriesPoints
      .map((pt) => ({ label: pt.label, val: pt[trendMetric] }))
      .filter(
        (x): x is { label: string; val: number } =>
          x.val !== null && x.val !== undefined && Number.isFinite(x.val)
      );
    if (valid.length === 0) return null;
    const total = valid.reduce((sum, x) => sum + x.val, 0);
    const avg = Math.round(total / valid.length);
    const peak = valid.reduce((best, x) => (x.val > best.val ? x : best), valid[0]);
    const fmt = (v: number) =>
      trendMetric === 'gmv' ? formatCurrency(v, currency, true) : formatNumber(v);
    return {
      totalDisplay: fmt(total),
      avgDisplay: fmt(avg),
      peakDisplay: `${fmt(peak.val)} (${peak.label})`,
    };
  }, [currency, seriesPoints, trendMetric]);

  const hasActiveSeriesData = useMemo(() => {
    if (seriesPoints.length === 0) return false;
    return seriesPoints.some((pt) => {
      const val = pt[trendMetric];
      return val !== null && val !== undefined && Number.isFinite(val);
    });
  }, [seriesPoints, trendMetric]);

  const trendChartStatus = useMemo(() => {
    if (trendMetric === 'gmv' && !canSeeMoney) return 'unavailable' as const;
    if (snapshot.financialSeriesState.status === 'error') return 'error' as const;
    if (snapshot.financialSeriesState.status === 'unavailable') return 'unavailable' as const;
    if (!hasActiveSeriesData) return 'empty' as const;
    return 'ready' as const;
  }, [canSeeMoney, hasActiveSeriesData, snapshot.financialSeriesState.status, trendMetric]);

  const trendMetricMeta = {
    gmv: {
      summary: 'Confirmed Gross Merchandise Value across active collection models.',
      specId: 'gmv',
      emptyReason: 'No GMV trend data available for this period.',
    },
    bookings: {
      summary: 'Verified confirmed booking count across the selected timeframe.',
      specId: 'total_bookings',
      emptyReason: 'No daily booking trend points available for this period.',
    },
    ticketsSold: {
      summary: 'Paid tickets issued across confirmed bookings (excludes complimentary passes).',
      specId: 'tickets_sold',
      emptyReason: 'No daily ticket sales trend points available for this period.',
    },
  }[trendMetric];

  return (
    <ChartCard
      title="Performance Over Time"
      summary={trendMetricMeta.summary}
      status={trendChartStatus}
      unavailableReason={
        trendMetric === 'gmv' && !canSeeMoney
          ? 'Financial charts are restricted to Executive and Finance roles.'
          : snapshot.financialSeriesState.reason ?? 'Trend data source not connected.'
      }
      emptyReason={trendMetricMeta.emptyReason}
      errorMessage={snapshot.financialSeriesState.errorMessage}
      onRetry={onRetry}
      onInspectSpec={() => onInspectSpec(trendMetricMeta.specId)}
      headerControls={
        <SegmentedControl<TrendMetricKey>
          value={trendMetric}
          ariaLabel="Performance chart metric"
          onChange={onChangeMetric}
          options={[
            { value: 'gmv', label: 'GMV' },
            { value: 'bookings', label: 'Bookings' },
            { value: 'ticketsSold', label: 'Tickets Sold' },
          ]}
        />
      }
      chartView={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <PlatformTrendChart points={seriesPoints} metric={trendMetric} currency={currency} />
          {trendSummary && (
            <div className="tw-separator-top dash-checkins-grid">
              <div className="mini-stat">
                <span className="type-footnote">Series Total</span>
                <strong className="type-title tabular">{trendSummary.totalDisplay}</strong>
              </div>
              <div className="mini-stat">
                <span className="type-footnote">Average / Period</span>
                <strong className="type-title tabular">{trendSummary.avgDisplay}</strong>
              </div>
              <div className="mini-stat">
                <span className="type-footnote">Peak Period</span>
                <strong className="type-title tabular">{trendSummary.peakDisplay}</strong>
              </div>
            </div>
          )}
        </div>
      }
      tableView={
        <table className="tw-table">
          <thead>
            <tr>
              <th>Period</th>
              {canSeeMoney && <th className="num">GMV</th>}
              <th className="num">Bookings</th>
              <th className="num">Tickets Sold</th>
            </tr>
          </thead>
          <tbody>
            {seriesPoints.map((pt) => (
              <tr key={pt.label}>
                <td>{pt.label}</td>
                {canSeeMoney && (
                  <td className="num">{formatCurrency(pt.gmv, currency)}</td>
                )}
                <td className="num">
                  {pt.bookings !== null && pt.bookings !== undefined ? formatNumber(pt.bookings) : '—'}
                </td>
                <td className="num">
                  {pt.ticketsSold !== null && pt.ticketsSold !== undefined
                    ? formatNumber(pt.ticketsSold)
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}
