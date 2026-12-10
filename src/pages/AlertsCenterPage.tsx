import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, Server, ServerOff } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { FormField } from '../components/ui/FormField';
import { TextArea } from '../components/ui/controls';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { ErrorState } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { useToast } from '../components/ui/Toast';
import { deriveAlertsSummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { mutateApiResource } from '../services/apiClient';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import type { AlertRecord } from '../types/entities';
import { formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface AlertsResponse {
  summary?: {
    critical?: number | null;
    high?: number | null;
    open?: number | null;
    acknowledged?: number | null;
    investigating?: number | null;
    resolved?: number | null;
    today?: number | null;
  };
  items: AlertRecord[];
}

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'severity', label: 'Severity', type: 'select', options: ['Critical', 'High', 'Warning', 'Info'].map((s) => ({ value: s, label: s })) },
  { key: 'category', label: 'Category', type: 'select', options: ['Financial', 'Inventory', 'Operations', 'System'].map((c) => ({ value: c, label: c })) },
  { key: 'status', label: 'Status', type: 'select', options: ['Open', 'Acknowledged', 'Investigating', 'Resolved', 'Reopened'].map((s) => ({ value: s, label: s })) },
  { key: 'organization', label: 'Organization', type: 'text', placeholder: 'Organization' },
  { key: 'event', label: 'Event', type: 'text', placeholder: 'Event' },
  { key: 'dateFrom', label: 'Detected after', type: 'date' },
];

export function AlertsCenterPage() {
  const { alertId } = useParams<{ alertId?: string }>();
  const { can } = useAuth();
  const { pushToast } = useToast();
  const canManageAlerts = can('alerts', 'manage');
  const canEditAlerts = can('alerts', 'edit');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedAlert, setSelectedAlert] = useState<AlertRecord | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [confirmState, setConfirmState] = useState<{ title: string; desc: string; nextStatus: AlertRecord['status'] } | null>(null);

  const res = useAsyncResource<AlertsResponse>(
    '/api/super-admin/alerts',
    { ...filterVals, q: search },
    'Alert monitoring source is not connected.',
    { items: [] }
  );

  const healthRes = useAsyncResource<{ monitored?: boolean; message?: string }>(
    '/api/super-admin/dashboard/health',
    {},
    'System health telemetry is not connected.',
    {}
  );

  const items = res.data?.items ?? [];

  useEffect(() => {
    if (res.status !== 'ready' || items.length === 0) return;
    registerSearchableRecords(
      items.map((a) => ({
        id: a.alertRef,
        category: 'Alerts',
        title: a.title,
        identifier: a.alertRef,
        meta: `${a.severity} · ${a.status}`,
        path: `/alerts/${a.alertRef}`,
      }))
    );
  }, [items, res.status]);

  useEffect(() => {
    if (alertId && items.length > 0) {
      const match = items.find((a) => a.alertRef === alertId);
      if (match) setSelectedAlert(match);
    }
  }, [alertId, items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((a) => {
      if (filterVals.severity && a.severity !== filterVals.severity) return false;
      if (filterVals.category && a.category !== filterVals.category) return false;
      if (filterVals.status && a.status !== filterVals.status) return false;
      if (q) {
        const hay = `${a.alertRef} ${a.title} ${a.relatedOrganization ?? ''} ${a.relatedEvent ?? ''} ${a.assignedAdmin ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk ? deriveAlertsSummary(items) : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const crit = pick(s?.critical, d?.critical);
    const high = pick(s?.high, d?.high);
    const open = pick(s?.open, d?.open);
    const ack = pick(s?.acknowledged, d?.acknowledged);
    const inv = pick(s?.investigating, d?.investigating);
    const resolved = pick(s?.resolved, d?.resolved);
    const today = pick(s?.today, d?.today);

    return [
      { id: 'crit', label: 'Critical Alerts', value: fmt(crit), status: st(crit) },
      { id: 'high', label: 'High Priority Alerts', value: fmt(high), status: st(high) },
      { id: 'open', label: 'Open Alerts', value: fmt(open), status: st(open) },
      { id: 'ack', label: 'Acknowledged', value: fmt(ack), status: st(ack) },
      { id: 'inv', label: 'Investigating', value: fmt(inv), status: st(inv) },
      { id: 'res', label: 'Resolved Alerts', value: fmt(resolved), status: st(resolved) },
      { id: 'tod', label: 'Alerts Today', value: fmt(today), status: st(today) },
    ];
  }, [items, res.data, res.status]);

  const columns: TableColumn<AlertRecord>[] = [
    { key: 'ref', header: 'Alert Ref', render: (r) => <span className="mono">{r.alertRef}</span> },
    { key: 'title', header: 'Alert Title', render: (r) => <strong>{r.title}</strong> },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    {
      key: 'sev',
      header: 'Severity',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.severity)} label={r.severity} />,
    },
    { key: 'org', header: 'Organization / Event', render: (r) => `${r.relatedOrganization ?? '—'} · ${r.relatedEvent ?? '—'}` },
    { key: 'first', header: 'First / Last Detected', render: (r) => `${r.firstDetected} → ${r.lastDetected}` },
    { key: 'adm', header: 'Assigned Admin', render: (r) => r.assignedAdmin ?? 'Unassigned' },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status)} label={r.status} /> },
    {
      key: 'act',
      header: 'Actions',
      render: (r) => (
        <Button size="sm" variant="tertiary" onClick={() => setSelectedAlert(r)}>
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Triage</span>
        </Button>
      ),
    },
  ];

  async function applyAlertStatus(nextStatus: AlertRecord['status']) {
    if (!selectedAlert) return;
    const outcome = await mutateApiResource(
      `/api/super-admin/alerts/${selectedAlert.alertRef}`,
      'PATCH',
      { status: nextStatus, note: noteInput.trim() || undefined },
      'Saving alert state changes requires a connected backend monitoring service.'
    );
    pushToast({
      tone: outcome.status === 'ready' ? 'success' : 'warning',
      title: outcome.status === 'ready' ? `Alert marked ${nextStatus}` : 'Action queued offline',
      description: outcome.status === 'ready' ? selectedAlert.alertRef : outcome.status === 'unavailable' ? outcome.reason : outcome.message,
    });
    setNoteInput('');
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Alerts Center' }]}
        title="Alerts Center"
        subtitle="Centralized exception queue for financial mismatches, negative inventory, scan anomalies, and integration incidents."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
      />

      <SummaryKpiGrid metrics={kpis} />

      <section className="tw-card" aria-label="System Health">
        <div className="kpi-card-top">
          <h2 className="type-headline">System Health</h2>
          <StatusBadge
            tone={
              healthRes.status === 'error'
                ? 'danger'
                : healthRes.status === 'ready' && healthRes.data?.monitored
                  ? 'success'
                  : 'neutral'
            }
            label={
              healthRes.status === 'error'
                ? 'Error'
                : healthRes.status === 'ready' && healthRes.data?.monitored
                  ? 'Healthy'
                  : 'Not Monitored'
            }
          />
        </div>
        {healthRes.status === 'error' ? (
          <ErrorState
            title="Health check failed"
            message={healthRes.errorMessage ?? 'Unable to reach system health telemetry.'}
            onRetry={() => void healthRes.reload()}
          />
        ) : (
          <div className="tw-recessed" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
            {healthRes.status === 'ready' && healthRes.data?.monitored ? (
              <Server size={18} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: 2, color: 'var(--status-success-text)' }} aria-hidden="true" />
            ) : (
              <ServerOff size={18} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            )}
            <div>
              <div className="type-callout" style={{ color: 'var(--text-primary)' }}>
                {healthRes.status === 'ready' && healthRes.data?.monitored
                  ? 'Health Telemetry Connected'
                  : 'Health Telemetry Unconnected'}
              </div>
              <p className="type-footnote" style={{ marginTop: 'var(--space-1)' }}>
                {healthRes.status === 'ready'
                  ? (healthRes.data?.message ?? 'All platform services and gate scanners operational.')
                  : healthRes.unavailableReason}
              </p>
            </div>
          </div>
        )}
      </section>

      <ModuleFilterBar
        fields={FILTER_FIELDS}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilterVals({})}
      />

      <section className="tw-card">
        <DataTable
          viewId="alerts.list"
          cardColumns={2}
          columns={columns}
          rows={filteredItems}
          rowKey={(r) => r.alertRef}
          status={res.status}
          unavailableReason={res.unavailableReason}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          emptyTitle="No alerts found"
          emptyDescription="Only alerts backed by active detection rules appear here."
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search alert ref, title, organization, event, or admin..."
          enableColumnChooser
          enablePagination
          renderCard={(r) => (
            <RecordCard
              title={r.title}
              subtitle={`${r.alertRef} · ${r.category}`}
              badges={
                <>
                  <StatusBadge tone={resolveStatusTone(r.severity)} label={r.severity} />
                  <StatusBadge tone={resolveStatusTone(r.status)} label={r.status} />
                </>
              }
              fields={[
                { label: 'Alert Ref', value: r.alertRef, mono: true },
                { label: 'Assigned Admin', value: r.assignedAdmin ?? 'Unassigned' },
                {
                  label: 'Organization / Event',
                  value: `${r.relatedOrganization ?? '—'} · ${r.relatedEvent ?? '—'}`,
                  fullWidth: true,
                },
                {
                  label: 'First / Last Detected',
                  value: `${r.firstDetected} → ${r.lastDetected}`,
                  fullWidth: true,
                },
              ]}
              actions={
                <Button size="sm" variant="tertiary" onClick={() => setSelectedAlert(r)}>
                  <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Triage</span>
                </Button>
              }
            />
          )}
          onRowClick={setSelectedAlert}
        />
      </section>

      <DetailDrawer open={Boolean(selectedAlert)} title={selectedAlert?.title ?? 'Alert Detail'} subtitle={selectedAlert?.alertRef} onClose={() => setSelectedAlert(null)}>
        {selectedAlert && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className="position-grid-2">
              <div className="mini-stat"><span className="type-footnote">Severity</span><StatusBadge tone={resolveStatusTone(selectedAlert.severity)} label={selectedAlert.severity} /></div>
              <div className="mini-stat"><span className="type-footnote">Status</span><StatusBadge tone={resolveStatusTone(selectedAlert.status)} label={selectedAlert.status} /></div>
              <div className="mini-stat"><span className="type-footnote">Detection Source</span><strong>{selectedAlert.detectionSource ?? '—'}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Rule / Threshold</span><strong>{selectedAlert.thresholdRule ?? '—'}</strong></div>
            </div>
            {selectedAlert.description && <p className="type-body">{selectedAlert.description}</p>}

            {(canEditAlerts || canManageAlerts) && (
              <div className="tw-separator-top" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <FormField id="alert-note" label="Internal Investigation Note">
                  <TextArea
                    id="alert-note"
                    rows={3}
                    value={noteInput}
                    onChange={setNoteInput}
                    placeholder="Add investigation context before status transition..."
                  />
                </FormField>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  <Button variant="secondary" onClick={() => setConfirmState({ title: 'Acknowledge Alert', desc: 'Confirm acknowledging this exception.', nextStatus: 'Acknowledged' })}>
                    Acknowledge
                  </Button>
                  <Button variant="tertiary" onClick={() => setConfirmState({ title: 'Mark Investigating', desc: 'Assign alert to Investigating state.', nextStatus: 'Investigating' })}>
                    Investigating
                  </Button>
                  <Button variant="primary" onClick={() => setConfirmState({ title: 'Resolve Alert', desc: 'Confirm operational exception has been resolved.', nextStatus: 'Resolved' })}>
                    <CheckCircle2 size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Resolve</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </DetailDrawer>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? 'Confirm Alert Update'}
        description={confirmState?.desc ?? ''}
        onConfirm={() => {
          const st = confirmState?.nextStatus;
          setConfirmState(null);
          if (st) void applyAlertStatus(st);
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
