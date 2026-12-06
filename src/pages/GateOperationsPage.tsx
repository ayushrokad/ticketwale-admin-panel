import { useMemo, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ChartCard } from '../components/ui/ChartCard';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SubNavTabs, type SubNavTabItem } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { useToast } from '../components/ui/Toast';
import { RankedComparisonBars } from '../charts/RankedComparisonBars';
import { deriveGateOpsSummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import type { GateScanRecord, GateStaffRecord } from '../types/entities';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface GateOpsResponse {
  summary?: {
    totalCheckIns?: number | null;
    todayCheckIns?: number | null;
    checkInRatePct?: number | null;
    remainingEligible?: number | null;
    successfulScans?: number | null;
    rejectedScans?: number | null;
    duplicateScans?: number | null;
    activeGateStaff?: number | null;
  };
  eventCheckIns: Array<{ eventTitle: string; checkedIn: number; eligible: number }>;
  scanOutcomes?: {
    valid: number;
    usedDuplicate: number;
    invalid: number;
    wrongEvent: number;
    expired: number;
  };
  scans: GateScanRecord[];
  staff: GateStaffRecord[];
}

type GateTab = 'overview' | 'scans' | 'staff';

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'event', label: 'Event', type: 'text', placeholder: 'Event name' },
  { key: 'zone', label: 'Zone', type: 'text', placeholder: 'Zone' },
  { key: 'gate', label: 'Gate', type: 'text', placeholder: 'Gate' },
  {
    key: 'result',
    label: 'Scan result',
    type: 'select',
    options: ['valid', 'used', 'invalid', 'cancelled', 'refunded', 'not-found', 'wrong-event', 'expired'].map((v) => ({
      value: v,
      label: v,
    })),
  },
  { key: 'date', label: 'Date', type: 'date' },
];

export function GateOperationsPage() {
  const { can } = useAuth();
  const { pushToast } = useToast();
  const canExport = can('gates', 'export');

  const [tab, setTab] = useState<GateTab>('overview');
  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedStaff, setSelectedStaff] = useState<GateStaffRecord | null>(null);

  const res = useAsyncResource<GateOpsResponse>(
    '/api/super-admin/gates',
    { ...filterVals, q: search },
    'Authoritative gate scan and validation telemetry is not connected.',
    { eventCheckIns: [], scans: [], staff: [] }
  );

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk
      ? deriveGateOpsSummary({
          scans: res.data?.scans ?? [],
          eventCheckIns: res.data?.eventCheckIns ?? [],
          staff: res.data?.staff ?? [],
        })
      : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const total = pick(s?.totalCheckIns, d?.totalCheckIns);
    const today = pick(s?.todayCheckIns, d?.todayCheckIns);
    const rate = pick(s?.checkInRatePct, d?.checkInRatePct);
    const rem = pick(s?.remainingEligible, d?.remainingEligible);
    const okScans = pick(s?.successfulScans, d?.successfulScans);
    const rejScans = pick(s?.rejectedScans, d?.rejectedScans);
    const dupScans = pick(s?.duplicateScans, d?.duplicateScans);
    const activeStaff = pick(s?.activeGateStaff, d?.activeGateStaff);

    return [
      { id: 'total', label: 'Total Check-ins', value: fmt(total), status: st(total) },
      { id: 'today', label: "Today's Check-ins", value: fmt(today), status: st(today) },
      { id: 'rate', label: 'Check-in Rate', value: rate !== undefined && rate !== null ? `${rate}%` : null, status: st(rate) },
      { id: 'rem', label: 'Remaining Eligible', value: fmt(rem), status: st(rem) },
      { id: 'ok', label: 'Successful Scans', value: fmt(okScans), status: st(okScans) },
      { id: 'rej', label: 'Rejected Scans', value: fmt(rejScans), status: st(rejScans) },
      { id: 'dup', label: 'Duplicate Scans (Used)', value: fmt(dupScans), status: st(dupScans) },
      { id: 'staff', label: 'Active Gate Staff', value: fmt(activeStaff), status: st(activeStaff) },
    ];
  }, [res.data, res.status]);

  const scanColumns: TableColumn<GateScanRecord>[] = [
    { key: 'ref', header: 'Scan Ref', render: (r) => <span className="mono">{r.scanRef}</span> },
    { key: 'tref', header: 'Ticket Ref', render: (r) => <span className="mono">{r.ticketRefMasked}</span> },
    { key: 'bref', header: 'Booking Ref', render: (r) => <span className="mono">{r.bookingRef}</span> },
    { key: 'evt', header: 'Event / Zone', render: (r) => `${r.eventTitle} · ${r.zoneName}` },
    { key: 'gate', header: 'Gate / Operator', render: (r) => `${r.gateName} · ${r.operatorName}` },
    { key: 'res', header: 'Result', render: (r) => <StatusBadge tone={resolveStatusTone(r.result, 'gate')} label={r.result} /> },
    { key: 'tm', header: 'Timestamp', sortValue: (r) => r.scanTimestamp, render: (r) => r.scanTimestamp },
  ];

  const staffColumns: TableColumn<GateStaffRecord>[] = [
    { key: 'name', header: 'Gate Staff', sortValue: (r) => r.name, render: (r) => <strong>{r.name}</strong> },
    { key: 'email', header: 'Email / Phone', render: (r) => `${r.email} · ${r.phoneMasked}` },
    { key: 'evt', header: 'Assigned Event', render: (r) => r.assignedEvent },
    { key: 'gate', header: 'Gate', render: (r) => r.assignedGate },
    { key: 'ast', header: 'Assignment', render: (r) => <StatusBadge tone={resolveStatusTone(r.assignmentStatus)} label={r.assignmentStatus} /> },
    { key: 'chk', header: 'Check-ins', align: 'right', sortValue: (r) => r.checkInCount, render: (r) => formatNumber(r.checkInCount) },
    { key: 'act', header: 'Last Activity', render: (r) => r.lastActivity ?? '—' },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <Button size="sm" variant="tertiary" onClick={() => setSelectedStaff(r)}>
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Profile</span>
        </Button>
      ),
    },
  ];

  const tabs: SubNavTabItem<GateTab>[] = [
    { id: 'overview', label: 'Overview & Check-in Charts' },
    { id: 'scans', label: 'Scan History' },
    { id: 'staff', label: 'Gate Staff' },
  ];

  function handleExport() {
    if (!canExport) return;
    exportRowsToCsv(
      'ticketwale-gate-scans.csv',
      ['Scan Ref', 'Ticket Ref', 'Booking Ref', 'Event', 'Zone', 'Gate', 'Operator', 'Result', 'Timestamp'],
      (res.data?.scans ?? []).map((s) => [s.scanRef, s.ticketRefMasked, s.bookingRef, s.eventTitle, s.zoneName, s.gateName, s.operatorName, s.result, s.scanTimestamp])
    );
    pushToast({ tone: 'success', title: 'Gate scan history exported' });
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Operations' }, { label: 'Gate Operations' }]}
        title="Gate Operations"
        subtitle="Backend-verified QR validation outcomes, event entry curves, scan history logs, and organizer gate staff assignments."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        primaryAction={
          canExport ? (
            <Button variant="primary" onClick={handleExport}>
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export Scan History</span>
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

      <SubNavTabs tabs={tabs} activeTab={tab} onChange={setTab} ariaLabel="Gate operations views" />

      {tab === 'overview' && (
        <div className="tab-content-stack">
          <ChartCard
            title="Check-ins by Event & Validation Integrity"
            summary="Only backend-confirmed validations increment check-ins; local scanner attempts without server validation are excluded."
            status={res.status === 'error' ? 'error' : (res.data?.eventCheckIns?.length ?? 0) > 0 ? 'ready' : 'empty'}
            emptyReason="No validated check-in records exist for the current selection."
            errorMessage={res.errorMessage}
            onRetry={() => void res.reload()}
            chartView={
              <RankedComparisonBars
                items={(res.data?.eventCheckIns ?? []).map((e) => ({
                  label: e.eventTitle,
                  value: e.checkedIn,
                  max: Math.max(1, e.eligible),
                  displayValue: `${formatNumber(e.checkedIn)} / ${formatNumber(e.eligible)}`,
                }))}
              />
            }
            tableView={
              <table className="tw-table">
                <thead><tr><th>Event</th><th className="num">Checked In</th><th className="num">Eligible</th></tr></thead>
                <tbody>
                  {(res.data?.eventCheckIns ?? []).map((e) => (
                    <tr key={e.eventTitle}><td>{e.eventTitle}</td><td className="num">{formatNumber(e.checkedIn)}</td><td className="num">{formatNumber(e.eligible)}</td></tr>
                  ))}
                </tbody>
              </table>
            }
          />

          <section className="tw-card" aria-label="Scan Outcomes Breakdown">
            <div className="kpi-card-top">
              <h2 className="type-headline">Scan Outcomes Breakdown</h2>
              <span className="type-footnote">Authoritative validation results</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <StatusBadge tone="success" label={`Valid: ${formatNumber(res.data?.scanOutcomes?.valid ?? (res.data?.scans ?? []).filter((s) => s.result === 'valid').length)}`} />
              <StatusBadge tone="warning" label={`Duplicate (Used): ${formatNumber(res.data?.scanOutcomes?.usedDuplicate ?? (res.data?.scans ?? []).filter((s) => s.result === 'used').length)}`} />
              <StatusBadge tone="danger" label={`Invalid: ${formatNumber(res.data?.scanOutcomes?.invalid ?? (res.data?.scans ?? []).filter((s) => s.result === 'invalid').length)}`} />
              <StatusBadge tone="danger" label={`Wrong Event: ${formatNumber(res.data?.scanOutcomes?.wrongEvent ?? (res.data?.scans ?? []).filter((s) => s.result === 'wrong-event').length)}`} />
              <StatusBadge tone="neutral" label={`Expired: ${formatNumber(res.data?.scanOutcomes?.expired ?? (res.data?.scans ?? []).filter((s) => s.result === 'expired').length)}`} />
            </div>
          </section>
        </div>
      )}

      {tab === 'scans' && (
        <section className="tw-card">
          <DataTable
            viewId="gates.scans"
            columns={scanColumns}
            rows={res.data?.scans ?? []}
            rowKey={(r) => r.scanRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No scan history recorded"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search scan ref, ticket ref, booking ref, gate, or operator..."
            enableColumnChooser
            enablePagination
            density="compact"
            renderCard={(r) => (
              <RecordCard
                title={`${r.eventTitle} · ${r.zoneName}`}
                subtitle={`${r.scanRef} · ${r.gateName}`}
                badges={<StatusBadge tone={resolveStatusTone(r.result, 'gate')} label={r.result} />}
                fields={[
                  { label: 'Scan Ref', value: r.scanRef, mono: true },
                  { label: 'Ticket Ref', value: r.ticketRefMasked, mono: true },
                  { label: 'Booking Ref', value: r.bookingRef, mono: true },
                  { label: 'Gate / Operator', value: `${r.gateName} · ${r.operatorName}` },
                  { label: 'Timestamp', value: r.scanTimestamp, fullWidth: true },
                ]}
              />
            )}
          />
        </section>
      )}

      {tab === 'staff' && (
        <section className="tw-card">
          <DataTable
            viewId="gates.staff"
            columns={staffColumns}
            rows={res.data?.staff ?? []}
            rowKey={(r) => r.staffRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No gate staff records found"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search gate staff name, email, event, or gate..."
            enablePagination
            renderCard={(r) => (
              <RecordCard
                title={r.name}
                subtitle={`${r.email} · ${r.phoneMasked}`}
                badges={<StatusBadge tone={resolveStatusTone(r.assignmentStatus)} label={r.assignmentStatus} />}
                fields={[
                  { label: 'Assigned Event', value: r.assignedEvent },
                  { label: 'Gate', value: r.assignedGate },
                  { label: 'Check-ins', value: formatNumber(r.checkInCount), tabular: true },
                  { label: 'Last Activity', value: r.lastActivity ?? '—' },
                ]}
                actions={
                  <Button size="sm" variant="tertiary" onClick={() => setSelectedStaff(r)}>
                    <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Profile</span>
                  </Button>
                }
              />
            )}
          />
        </section>
      )}

      <DetailDrawer open={Boolean(selectedStaff)} title={selectedStaff?.name ?? 'Gate Staff'} subtitle={selectedStaff?.assignedEvent} onClose={() => setSelectedStaff(null)}>
        {selectedStaff && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="mini-stat"><span className="type-footnote">Email</span><strong>{selectedStaff.email}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Assigned Gate</span><strong>{selectedStaff.assignedGate}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Verified Check-ins</span><strong className="tabular">{formatNumber(selectedStaff.checkInCount)}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Account Status</span><StatusBadge tone={resolveStatusTone(selectedStaff.accountStatus, 'gate')} label={selectedStaff.accountStatus} /></div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
