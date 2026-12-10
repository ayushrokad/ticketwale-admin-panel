import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, Eye, Pause, Play } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SubNavTabs } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { Timeline, type TimelineEntry } from '../components/ui/Timeline';
import { useToast } from '../components/ui/Toast';
import { deriveLiveActivitySummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface LiveActivityItem {
  activityRef: string;
  title: string;
  description: string;
  category: string;
  actor: string;
  organization: string;
  event: string;
  relatedRef: string;
  severity: 'info' | 'warning' | 'critical';
  result: string;
  timestamp: string;
  source: string;
}

interface LiveActivityResponse {
  summary?: {
    totalToday?: number | null;
    bookingsToday?: number | null;
    paymentsCompletedToday?: number | null;
    newOrganizationsToday?: number | null;
    newEventsToday?: number | null;
    exceptionsToday?: number | null;
  };
  items: LiveActivityItem[];
}

const FILTER_FIELDS: ModuleFilterField[] = [
  {
    key: 'category',
    label: 'Activity category',
    type: 'select',
    options: ['Organizations', 'Events', 'Customers', 'Bookings', 'Payments', 'Refunds', 'Payouts', 'Tickets & Inventory', 'Gate Operations', 'Platform Team', 'Roles & Permissions', 'Security'].map((c) => ({ value: c, label: c })),
  },
  { key: 'severity', label: 'Severity', type: 'select', options: [{ value: 'info', label: 'Info' }, { value: 'warning', label: 'Warning' }, { value: 'critical', label: 'Critical' }] },
  { key: 'organization', label: 'Organization', type: 'text', placeholder: 'Organization' },
  { key: 'event', label: 'Event', type: 'text', placeholder: 'Event' },
  { key: 'actor', label: 'Actor', type: 'text', placeholder: 'Actor name/email' },
  { key: 'dateFrom', label: 'Date', type: 'date' },
];

export function LiveActivityPage() {
  const { can } = useAuth();
  const { pushToast } = useToast();
  const canExport = can('live_activity', 'export');

  const [viewMode, setViewMode] = useState<'feed' | 'table'>('table');
  const [pollingPaused, setPollingPaused] = useState(true);
  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedActivity, setSelectedActivity] = useState<LiveActivityItem | null>(null);

  const res = useAsyncResource<LiveActivityResponse>(
    '/api/super-admin/activity',
    { ...filterVals, q: search },
    'Activity stream source is not connected.',
    { items: [] }
  );

  useEffect(() => {
    if (pollingPaused) return;
    const id = setInterval(() => {
      void res.reload();
    }, 30000);
    return () => clearInterval(id);
  }, [pollingPaused, res.reload]);

  const items = res.data?.items ?? [];

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((a) => {
      if (filterVals.category && a.category !== filterVals.category) return false;
      if (filterVals.severity && a.severity !== filterVals.severity) return false;
      if (filterVals.actor && !a.actor.toLowerCase().includes(filterVals.actor.toLowerCase())) return false;
      if (q) {
        const hay = `${a.activityRef} ${a.title} ${a.actor} ${a.organization} ${a.event} ${a.relatedRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk ? deriveLiveActivitySummary(items) : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const total = pick(s?.totalToday, d?.totalToday);
    const bk = pick(s?.bookingsToday, d?.bookingsToday);
    const pay = pick(s?.paymentsCompletedToday, d?.paymentsCompletedToday);
    const orgs = pick(s?.newOrganizationsToday, d?.newOrganizationsToday);
    const evts = pick(s?.newEventsToday, d?.newEventsToday);
    const exc = pick(s?.exceptionsToday, d?.exceptionsToday);

    return [
      { id: 'tot', label: 'Activities Today', value: fmt(total), status: st(total) },
      { id: 'bk', label: 'Bookings Today', value: fmt(bk), status: st(bk) },
      { id: 'pay', label: 'Payments Completed', value: fmt(pay), status: st(pay) },
      { id: 'org', label: 'New Organizations', value: fmt(orgs), status: st(orgs) },
      { id: 'evt', label: 'New Events', value: fmt(evts), status: st(evts) },
      { id: 'exc', label: 'Operational Exceptions', value: fmt(exc), status: st(exc) },
    ];
  }, [items, res.data, res.status]);

  const columns: TableColumn<LiveActivityItem>[] = [
    { key: 'ref', header: 'Activity Ref', render: (r) => <span className="mono">{r.activityRef}</span> },
    { key: 'title', header: 'Activity', render: (r) => <strong>{r.title}</strong> },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    { key: 'actor', header: 'Actor', render: (r) => r.actor },
    { key: 'ent', header: 'Related Entity', render: (r) => <span className="mono">{r.relatedRef}</span> },
    { key: 'org', header: 'Organization / Event', render: (r) => `${r.organization} · ${r.event}` },
    { key: 'sev', header: 'Severity', render: (r) => <StatusBadge tone={resolveStatusTone(r.severity)} label={r.severity} /> },
    { key: 'tm', header: 'Timestamp', sortValue: (r) => r.timestamp, render: (r) => r.timestamp },
    {
      key: 'act',
      header: 'Actions',
      render: (r) => (
        <Button size="sm" variant="tertiary" onClick={() => setSelectedActivity(r)}>
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Details</span>
        </Button>
      ),
    },
  ];

  const timelineEntries: TimelineEntry[] = filteredItems.map((a) => ({
    id: a.activityRef,
    title: a.title,
    description: a.description,
    actor: a.actor,
    reference: a.relatedRef,
    timestamp: a.timestamp,
    tone: a.severity === 'critical' ? 'danger' : a.severity === 'warning' ? 'warning' : 'info',
    statusLabel: a.category,
  }));

  function copyRef(text: string) {
    navigator.clipboard?.writeText(text);
    pushToast({ tone: 'success', title: 'Reference copied', description: text });
  }

  function handleExport() {
    if (!canExport) return;
    exportRowsToCsv(
      'ticketwale-live-activity.csv',
      ['Activity Ref', 'Title', 'Category', 'Actor', 'Related Ref', 'Severity', 'Timestamp'],
      filteredItems.map((a) => [a.activityRef, a.title, a.category, a.actor, a.relatedRef, a.severity, a.timestamp])
    );
    pushToast({ tone: 'success', title: 'Activity log exported' });
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Live Activity' }]}
        title="Live Activity"
        subtitle="Chronological platform event log. Polling interval: every 30s when enabled (periodic refresh, not a real-time socket)."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        secondaryActions={
          <>
            <StatusBadge
              tone={pollingPaused ? 'neutral' : 'info'}
              label={pollingPaused ? 'Polling Paused' : 'Polling Every 30s'}
            />
            <Button variant="tertiary" onClick={() => setPollingPaused((p) => !p)}>
              {pollingPaused ? <Play size={14} strokeWidth={1.5} aria-hidden="true" /> : <Pause size={14} strokeWidth={1.5} aria-hidden="true" />}
              <span>{pollingPaused ? 'Resume Polling' : 'Pause Updates'}</span>
            </Button>
          </>
        }
        primaryAction={
          canExport ? (
            <Button variant="primary" onClick={handleExport}>
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export Activity</span>
            </Button>
          ) : undefined
        }
      />

      <SummaryKpiGrid metrics={kpis} />

      <ModuleFilterBar
        fields={FILTER_FIELDS}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilterVals({})}
      />

      <SubNavTabs
        tabs={[
          { id: 'table', label: 'Activity Table' },
          { id: 'feed', label: 'Chronological Feed' },
        ]}
        activeTab={viewMode}
        onChange={setViewMode}
        ariaLabel="Activity presentation"
      />

      {viewMode === 'table' ? (
        <section className="tw-card">
          <DataTable
            viewId="live-activity.table"
            columns={columns}
            rows={filteredItems}
            rowKey={(r) => r.activityRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            errorMessage={res.errorMessage}
            onRetry={() => void res.reload()}
            emptyTitle="No activity recorded"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search activity ref, title, actor, organization, event, or booking ref..."
            enableColumnChooser
            enablePagination
            density="compact"
            renderCard={(r) => (
              <RecordCard
                title={r.title}
                subtitle={`${r.activityRef} · ${r.category}`}
                badges={<StatusBadge tone={resolveStatusTone(r.severity)} label={r.severity} />}
                fields={[
                  { label: 'Activity Ref', value: r.activityRef, mono: true },
                  { label: 'Actor', value: r.actor },
                  { label: 'Related Entity', value: r.relatedRef, mono: true },
                  { label: 'Organization / Event', value: `${r.organization} · ${r.event}`, fullWidth: true },
                  { label: 'Timestamp', value: r.timestamp, fullWidth: true },
                ]}
                actions={
                  <Button size="sm" variant="tertiary" onClick={() => setSelectedActivity(r)}>
                    <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Details</span>
                  </Button>
                }
              />
            )}
            onRowClick={setSelectedActivity}
          />
        </section>
      ) : (
        <section className="tw-card">
          <Timeline entries={timelineEntries} />
        </section>
      )}

      <DetailDrawer open={Boolean(selectedActivity)} title={selectedActivity?.title ?? 'Activity'} subtitle={selectedActivity?.activityRef} onClose={() => setSelectedActivity(null)}>
        {selectedActivity && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="mini-stat"><span className="type-footnote">Description</span><span>{selectedActivity.description}</span></div>
            <div className="mini-stat"><span className="type-footnote">Actor</span><strong>{selectedActivity.actor}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Source</span><span>{selectedActivity.source}</span></div>
            <div className="mini-stat"><span className="type-footnote">Related Record</span><strong className="mono">{selectedActivity.relatedRef}</strong></div>
            <Button variant="secondary" onClick={() => copyRef(selectedActivity.relatedRef)}>
              <Copy size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Copy Reference</span>
            </Button>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
