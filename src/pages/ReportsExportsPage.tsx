import { useMemo, useState } from 'react';
import { Download, Eye, FilePlus2, RotateCw, Trash2 } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { FormField } from '../components/ui/FormField';
import { Checkbox, SegmentedControl, SelectField } from '../components/ui/controls';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useToast } from '../components/ui/Toast';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { mutateApiResource } from '../services/apiClient';
import type { ReportHistoryRecord } from '../types/entities';
import { resolveStatusTone } from '../utils/statusTone';

interface ReportsResponse {
  items: ReportHistoryRecord[];
}

const REPORT_CATEGORIES: Array<{ category: ReportHistoryRecord['category']; types: string[] }> = [
  { category: 'Business', types: ['Platform Overview', 'Organization Performance', 'Event Performance', 'Customer Growth'] },
  { category: 'Financial', types: ['GMV', 'Platform Revenue', 'Collection Model Breakdown', 'Commission', 'Organizer Balances', 'Transactions', 'Refunds', 'Payouts', 'Settlements', 'Reconciliation'] },
  { category: 'Operational', types: ['Bookings', 'Tickets', 'Inventory', 'Check-ins', 'Gate Staff Activity', 'Alerts & Exceptions'] },
  { category: 'Administrative', types: ['Platform Team Activity', 'Role & Permission Changes', 'Audit Logs'] },
];

const SELECTABLE_COLUMNS = ['Reference', 'Name', 'Organization', 'Event', 'Collection Model', 'Currency', 'Gross Value', 'Status', 'Timestamp'];

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'category', label: 'Category', type: 'select', options: ['Business', 'Financial', 'Operational', 'Administrative'].map((c) => ({ value: c, label: c })) },
  { key: 'status', label: 'Status', type: 'select', options: ['Ready', 'Processing', 'Failed', 'Expired'].map((s) => ({ value: s, label: s })) },
  { key: 'format', label: 'Format', type: 'select', options: ['CSV', 'XLSX', 'PDF'].map((f) => ({ value: f, label: f })) },
  { key: 'dateFrom', label: 'Requested after', type: 'date' },
];

export function ReportsExportsPage() {
  const { can } = useAuth();
  const { pushToast } = useToast();
  const canCreate = can('reports', 'create');
  const canManage = can('reports', 'manage');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [builderOpen, setBuilderOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedCols, setSelectedCols] = useState<string[]>(['Reference', 'Name', 'Collection Model', 'Currency', 'Status']);
  const [form, setForm] = useState({
    category: 'Financial' as ReportHistoryRecord['category'],
    reportType: 'Collection Model Breakdown',
    dateRange: 'last_30d',
    organization: '',
    event: '',
    collectionModel: 'all',
    currency: 'INR',
    grouping: 'organization',
    sortOrder: 'newest',
    format: 'CSV' as ReportHistoryRecord['format'],
  });
  const [confirmDeleteRef, setConfirmDeleteRef] = useState<string | null>(null);

  const res = useAsyncResource<ReportsResponse>(
    '/api/super-admin/reports',
    { ...filterVals, q: search },
    'Report generation service is not connected.',
    { items: [] }
  );

  const items = res.data?.items ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((r) => {
      if (filterVals.category && r.category !== filterVals.category) return false;
      if (filterVals.status && r.status !== filterVals.status) return false;
      if (filterVals.format && r.format !== filterVals.format) return false;
      if (q) {
        const hay = `${r.reportRef} ${r.reportName} ${r.requestedBy}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const activeCategoryTypes = REPORT_CATEGORIES.find((c) => c.category === form.category)?.types ?? [];

  const columns: TableColumn<ReportHistoryRecord>[] = [
    { key: 'ref', header: 'Report Ref', render: (r) => <span className="mono">{r.reportRef}</span> },
    { key: 'name', header: 'Report Name', sortValue: (r) => r.reportName, render: (r) => <strong>{r.reportName}</strong> },
    { key: 'cat', header: 'Category', render: (r) => r.category },
    { key: 'by', header: 'Requested By', render: (r) => r.requestedBy },
    { key: 'flt', header: 'Filters Applied', render: (r) => r.appliedFiltersSummary },
    { key: 'tm', header: 'Requested / Completed', sortValue: (r) => r.requestedTime, render: (r) => `${r.requestedTime} → ${r.completedTime ?? '—'}` },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'report')} label={r.status} /> },
    { key: 'fmt', header: 'Format', render: (r) => <span className="mono">{r.format}</span> },
    { key: 'exp', header: 'Expires', defaultHidden: true, render: (r) => r.expiration ?? '—' },
    {
      key: 'act',
      header: 'Actions',
      render: (r) => (
        <div style={{ display: 'inline-flex', gap: 'var(--space-1)' }}>
          <Button
            iconOnly
            variant="tertiary"
            aria-label="Download report"
            tooltip="Download"
            disabled={!r.downloadUrl}
            onClick={() => pushToast({ tone: 'info', title: 'Download triggered', description: r.reportName })}
          >
            <Download size={14} strokeWidth={1.5} aria-hidden="true" />
          </Button>
          <Button
            iconOnly
            variant="tertiary"
            aria-label="Re-run report"
            tooltip="Re-run"
            onClick={async () => {
              await mutateApiResource(`/api/super-admin/reports/${r.reportRef}/rerun`, 'POST', {});
              pushToast({ tone: 'info', title: 'Report re-run requested', description: r.reportRef });
            }}
          >
            <RotateCw size={14} strokeWidth={1.5} aria-hidden="true" />
          </Button>
          {canManage && (
            <Button
              iconOnly
              variant="destructive-outline"
              aria-label="Delete report"
              tooltip="Delete"
              onClick={() => setConfirmDeleteRef(r.reportRef)}
            >
              <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    const outcome = await mutateApiResource(
      '/api/super-admin/reports',
      'POST',
      { ...form, columns: selectedCols },
      'Scheduling async report generation requires a connected export worker service.'
    );
    pushToast({
      tone: outcome.status === 'ready' ? 'success' : 'warning',
      title: outcome.status === 'ready' ? 'Report job created' : 'Builder request offline',
      description: outcome.status === 'ready' ? `${form.reportType} (${form.format})` : outcome.status === 'unavailable' ? outcome.reason : outcome.message,
    });
    setBuilderOpen(false);
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Insights' }, { label: 'Reports & Exports' }]}
        title="Reports & Exports"
        subtitle="Build filtered, permission-scoped CSV, XLSX, and PDF exports with PII masking and audit trails."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        primaryAction={
          canCreate ? (
            <Button variant="primary" onClick={() => setBuilderOpen(true)}>
              <FilePlus2 size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Create Report</span>
            </Button>
          ) : undefined
        }
      />

      <section className="kpi-grid-4" aria-label="Report categories">
        {REPORT_CATEGORIES.map((cat) => (
          <article key={cat.category} className="tw-card">
            <h2 className="type-headline">{cat.category} Reports</h2>
            <p className="type-footnote">{cat.types.join(' · ')}</p>
          </article>
        ))}
      </section>

      <ModuleFilterBar
        fields={FILTER_FIELDS}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilterVals({})}
      />

      <section className="tw-card">
        <DataTable
          viewId="reports.list"
          columns={columns}
          rows={filtered}
          rowKey={(r) => r.reportRef}
          status={res.status}
          unavailableReason={res.unavailableReason}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          emptyTitle="No generated reports found"
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search report name, reference, or requester..."
          enableColumnChooser
          enablePagination
          renderCard={(r) => (
            <RecordCard
              title={r.reportName}
              subtitle={`${r.reportRef} · ${r.category}`}
              badges={
                <>
                  <StatusBadge tone={resolveStatusTone(r.status, 'report')} label={r.status} />
                  <span className="mono">{r.format}</span>
                </>
              }
              fields={[
                { label: 'Report Ref', value: r.reportRef, mono: true },
                { label: 'Requested By', value: r.requestedBy },
                { label: 'Format', value: r.format, mono: true },
                { label: 'Expires', value: r.expiration ?? '—' },
                { label: 'Filters Applied', value: r.appliedFiltersSummary, fullWidth: true },
                { label: 'Requested / Completed', value: `${r.requestedTime} → ${r.completedTime ?? '—'}`, fullWidth: true },
              ]}
              actions={
                <div style={{ display: 'inline-flex', gap: 'var(--space-1)' }}>
                  <Button
                    iconOnly
                    variant="tertiary"
                    aria-label="Download report"
                    tooltip="Download"
                    disabled={!r.downloadUrl}
                    onClick={() => pushToast({ tone: 'info', title: 'Download triggered', description: r.reportName })}
                  >
                    <Download size={14} strokeWidth={1.5} aria-hidden="true" />
                  </Button>
                  <Button
                    iconOnly
                    variant="tertiary"
                    aria-label="Re-run report"
                    tooltip="Re-run"
                    onClick={async () => {
                      await mutateApiResource(`/api/super-admin/reports/${r.reportRef}/rerun`, 'POST', {});
                      pushToast({ tone: 'info', title: 'Report re-run requested', description: r.reportRef });
                    }}
                  >
                    <RotateCw size={14} strokeWidth={1.5} aria-hidden="true" />
                  </Button>
                  {canManage && (
                    <Button
                      iconOnly
                      variant="destructive-outline"
                      aria-label="Delete report"
                      tooltip="Delete"
                      onClick={() => setConfirmDeleteRef(r.reportRef)}
                    >
                      <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                  )}
                </div>
              }
            />
          )}
        />
      </section>

      <DetailDrawer open={builderOpen} title="Report Builder" subtitle="All exports enforce RBAC masking & applied filter definitions" onClose={() => setBuilderOpen(false)}>
        <form onSubmit={submitReport} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <FormField id="rp-cat" label="Category">
            <SelectField<ReportHistoryRecord['category']>
              id="rp-cat"
              searchable={false}
              value={form.category}
              onChange={(c) => {
                const firstType = REPORT_CATEGORIES.find((x) => x.category === c)?.types[0] ?? '';
                setForm({ ...form, category: c, reportType: firstType });
              }}
              options={REPORT_CATEGORIES.map((c) => ({ value: c.category, label: c.category }))}
            />
          </FormField>

          <FormField id="rp-type" label="Report Type">
            <SelectField
              id="rp-type"
              searchable={activeCategoryTypes.length > 6}
              value={form.reportType}
              onChange={(reportType) => setForm({ ...form, reportType })}
              options={activeCategoryTypes.map((t) => ({ value: t, label: t }))}
            />
          </FormField>

          <FormField id="rp-range" label="Date Range">
            <SegmentedControl
              value={form.dateRange}
              onChange={(dateRange) => setForm({ ...form, dateRange })}
              ariaLabel="Report date range"
              options={[
                { value: 'last_7d', label: 'Last 7d' },
                { value: 'last_30d', label: 'Last 30d' },
                { value: 'last_90d', label: 'Last 90d' },
              ]}
            />
          </FormField>

          <FormField id="rp-curr" label="Currency">
            <SegmentedControl
              value={form.currency}
              onChange={(currency) => setForm({ ...form, currency })}
              ariaLabel="Report currency"
              options={[
                { value: 'INR', label: 'INR (₹)' },
                { value: 'USD', label: 'USD ($)' },
                { value: 'AED', label: 'AED' },
              ]}
            />
          </FormField>

          <FormField id="rp-fmt" label="Output Format">
            <SegmentedControl<ReportHistoryRecord['format']>
              value={form.format}
              onChange={(format) => setForm({ ...form, format })}
              ariaLabel="Report output format"
              options={[
                { value: 'CSV', label: 'CSV' },
                { value: 'XLSX', label: 'XLSX' },
                { value: 'PDF', label: 'PDF' },
              ]}
            />
          </FormField>

          <div>
            <div className="tw-label" style={{ marginBottom: 'var(--space-2)' }}>Selected Columns</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              {SELECTABLE_COLUMNS.map((col) => (
                <Checkbox
                  key={col}
                  checked={selectedCols.includes(col)}
                  label={<span className="type-footnote" style={{ color: 'var(--text-primary)' }}>{col}</span>}
                  onChange={() =>
                    setSelectedCols((prev) =>
                      prev.includes(col) ? (prev.length > 1 ? prev.filter((c) => c !== col) : prev) : [...prev, col]
                    )
                  }
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
            <Button type="button" variant="secondary" onClick={() => setPreviewOpen((p) => !p)}>
              <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>{previewOpen ? 'Hide Preview' : 'Preview Spec'}</span>
            </Button>
            <Button type="submit" variant="primary">Generate Report</Button>
          </div>

          {previewOpen && (
            <div className="tw-recessed" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div className="type-headline">{form.reportType} ({form.format})</div>
              <div className="type-footnote">Range: {form.dateRange} · Currency: {form.currency} · Model: {form.collectionModel}</div>
              <div className="type-footnote">Columns: {selectedCols.join(', ')}</div>
            </div>
          )}
        </form>
      </DetailDrawer>

      <ConfirmDialog
        open={Boolean(confirmDeleteRef)}
        title="Delete Generated Report"
        description={`Delete report artifact ${confirmDeleteRef ?? ''}?`}
        destructive
        onConfirm={async () => {
          const ref = confirmDeleteRef;
          setConfirmDeleteRef(null);
          if (ref) {
            await mutateApiResource(`/api/super-admin/reports/${ref}`, 'DELETE', {});
            pushToast({ tone: 'info', title: 'Report deletion requested', description: ref });
          }
        }}
        onCancel={() => setConfirmDeleteRef(null)}
      />
    </div>
  );
}
