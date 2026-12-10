import { useCallback, useEffect, useMemo, useState } from 'react';
import { canViewFinancialAmounts } from '@/auth/permissions';
import { useAuth } from '@/auth/AuthContext';
import type { TrendMetricKey } from '@/charts/PlatformTrendChart';
import { DEFAULT_FILTERS } from '@/components/ui/FilterBar';
import { buildUnconfiguredSnapshot, fetchDashboardSnapshot } from '@/data/dashboardAdapter';
import type { DashboardFilterState, DashboardSnapshot, KpiValueItem } from '@/types/dashboard';
import { formatNumber } from '@/utils/formatters';
import {
  type AttentionItem,
  PRIMARY_KPI_ORDER,
  SECONDARY_KPI_ORDER,
  formatReadableTimestamp,
} from '../types/dashboard.types';

export function useDashboardData({
  apiBaseUrlOverride,
  fetchImpl,
}: {
  apiBaseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { user, can, token } = useAuth();
  const [filters, setFilters] = useState<DashboardFilterState>(DEFAULT_FILTERS);
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(() =>
    buildUnconfiguredSnapshot(DEFAULT_FILTERS, user.role)
  );
  const [loading, setLoading] = useState(false);

  const canSeeMoney = canViewFinancialAmounts(user.role);
  const canExport = can('dashboard', 'export');

  const [trendMetric, setTrendMetric] = useState<TrendMetricKey>(() =>
    canSeeMoney ? 'gmv' : 'bookings'
  );

  useEffect(() => {
    if (!canSeeMoney) {
      setTrendMetric((current) => (current === 'gmv' ? 'bookings' : current));
    }
  }, [canSeeMoney]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchDashboardSnapshot(filters, user.role, {
        baseUrl: apiBaseUrlOverride,
        fetchImpl,
        token,
      });
      setSnapshot(data);
    } finally {
      setLoading(false);
    }
  }, [filters, user.role, apiBaseUrlOverride, fetchImpl, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const filterQueryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('range', filters.datePreset);
    if (filters.collectionModel !== 'all') params.set('model', filters.collectionModel);
    if (filters.organizationId && filters.organizationId !== 'all') params.set('org', filters.organizationId);
    if (filters.eventId && filters.eventId !== 'all') params.set('event', filters.eventId);
    if (filters.city && filters.city !== 'all') params.set('city', filters.city);
    return `?${params.toString()}`;
  }, [filters]);

  const primaryKpis = useMemo<KpiValueItem[]>(() => {
    const byId = new Map(snapshot.executiveKpis.map((k) => [k.id, k]));
    return PRIMARY_KPI_ORDER.map((id) => byId.get(id)).filter(
      (item): item is KpiValueItem => Boolean(item)
    );
  }, [snapshot.executiveKpis]);

  const secondaryKpis = useMemo<KpiValueItem[]>(() => {
    const byId = new Map(snapshot.executiveKpis.map((k) => [k.id, k]));
    return SECONDARY_KPI_ORDER.map((id) => byId.get(id)).filter(
      (item): item is KpiValueItem => Boolean(item)
    );
  }, [snapshot.executiveKpis]);

  const attentionItems = useMemo<AttentionItem[]>(() => {
    const list: AttentionItem[] = [];

    for (const al of snapshot.alerts.rows) {
      list.push({
        id: al.id,
        severity: al.severity,
        title: al.title,
        detail: `${al.relatedEntity} · ${formatReadableTimestamp(al.detectedAt)}`,
        actionLabel: 'Investigate',
        to: `/alerts/${al.id}`,
      });
    }

    if (snapshot.inventorySummary.status === 'ready') {
      const alreadyMentioned = new Set(list.map((i) => i.title.toLowerCase()));
      for (const ev of snapshot.inventorySummary.events) {
        if (ev.available < 0) {
          list.push({
            id: `neg-${ev.eventRef}`,
            severity: 'critical',
            title: `Negative inventory: ${ev.eventTitle}`,
            detail: `${ev.available} available · ${ev.organizerName}`,
            actionLabel: 'Inspect',
            to: `/events/${ev.eventRef}`,
          });
        } else if (
          ev.capacity > 0 &&
          ev.available > 0 &&
          ev.available / ev.capacity <= 0.15 &&
          !alreadyMentioned.has(ev.eventTitle.toLowerCase())
        ) {
          const pctLeft = Math.round((ev.available / ev.capacity) * 100);
          list.push({
            id: `low-${ev.eventRef}`,
            severity: 'warning',
            title: `Low inventory: ${ev.eventTitle}`,
            detail: `${formatNumber(ev.available)} left (${pctLeft}% remaining)`,
            actionLabel: 'Review',
            to: `/events/${ev.eventRef}`,
          });
        }
      }
    }

    const severityOrder = { critical: 0, warning: 1, info: 2 };
    return list.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  }, [snapshot.alerts.rows, snapshot.inventorySummary.events, snapshot.inventorySummary.status]);

  const topEvents = useMemo(
    () => [...snapshot.inventorySummary.events].sort((a, b) => b.sold - a.sold).slice(0, 5),
    [snapshot.inventorySummary.events]
  );

  const recentActivityRows = useMemo(
    () => snapshot.recentActivity.rows.slice(0, 5),
    [snapshot.recentActivity.rows]
  );

  return {
    filters,
    setFilters,
    resetFilters: () => setFilters(DEFAULT_FILTERS),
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
  };
}
