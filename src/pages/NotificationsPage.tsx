import { useMemo, useState } from 'react';
import { BellPlus, Download, Eye, RotateCw } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { FormField } from '../components/ui/FormField';
import { SelectField, TextArea, TextField } from '../components/ui/controls';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { useToast } from '../components/ui/Toast';
import { deriveNotificationsSummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { mutateApiResource } from '../services/apiClient';
import type { NotificationRecord } from '../types/entities';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface NotificationsResponse {
  summary?: {
    total?: number | null;
    sent?: number | null;
    delivered?: number | null;
    failed?: number | null;
    pending?: number | null;
    deliveryRatePct?: number | null;
  };
  items: NotificationRecord[];
}

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'category', label: 'Category', type: 'select', options: ['Booking', 'Payment', 'Refund', 'Event', 'Ticket', 'Gate Operations', 'Organization', 'Security', 'System'].map((c) => ({ value: c, label: c })) },
  { key: 'channel', label: 'Channel', type: 'select', options: ['Email', 'SMS', 'Push', 'In-App'].map((c) => ({ value: c, label: c })) },
  { key: 'deliveryStatus', label: 'Delivery status', type: 'select', options: ['Sent', 'Delivered', 'Failed', 'Pending'].map((s) => ({ value: s, label: s })) },
  { key: 'recipientType', label: 'Recipient type', type: 'select', options: ['Customer', 'Organizer', 'Team', 'Gate Staff'].map((r) => ({ value: r, label: r })) },
  { key: 'dateFrom', label: 'Date from', type: 'date' },
];

export function NotificationsPage() {
  const { can } = useAuth();
  const { pushToast } = useToast();
  const canCreate = can('notifications', 'create');
  const canExport = can('notifications', 'export');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedItem, setSelectedItem] = useState<NotificationRecord | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerForm, setComposerForm] = useState({
    recipientType: 'Organizer',
    category: 'System',
    channel: 'Email',
    subject: '',
    body: '',
  });
  const [composerErr, setComposerErr] = useState('');
  const [confirmSend, setConfirmSend] = useState(false);

  const res = useAsyncResource<NotificationsResponse>(
    '/api/super-admin/notifications',
    { ...filterVals, q: search },
    'Notifications delivery service is not connected.',
    { items: [] }
  );

  const items = res.data?.items ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((n) => {
      if (filterVals.category && n.category !== filterVals.category) return false;
      if (filterVals.channel && n.channel !== filterVals.channel) return false;
      if (filterVals.deliveryStatus && n.deliveryStatus !== filterVals.deliveryStatus) return false;
      if (filterVals.recipientType && n.recipientType !== filterVals.recipientType) return false;
      if (q) {
        const hay = `${n.notificationRef} ${n.recipientName} ${n.subject} ${n.relatedRecordRef ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk ? deriveNotificationsSummary(items) : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const total = pick(s?.total, d?.total);
    const sent = pick(s?.sent, d?.sent);
    const delivered = pick(s?.delivered, d?.delivered);
    const failed = pick(s?.failed, d?.failed);
    const pending = pick(s?.pending, d?.pending);
    const rate = pick(s?.deliveryRatePct, d?.deliveryRatePct);

    return [
      { id: 'tot', label: 'Total Notifications', value: fmt(total), status: st(total) },
      { id: 'sent', label: 'Sent', value: fmt(sent), status: st(sent) },
      { id: 'deliv', label: 'Delivered', value: fmt(delivered), status: st(delivered) },
      { id: 'fail', label: 'Failed', value: fmt(failed), status: st(failed) },
      { id: 'pend', label: 'Pending', value: fmt(pending), status: st(pending) },
      { id: 'rate', label: 'Delivery Rate', value: rate !== undefined && rate !== null ? `${rate}%` : null, status: st(rate) },
    ];
  }, [items, res.data, res.status]);

  const columns: TableColumn<NotificationRecord>[] = [
    { key: 'ref', header: 'Notification Ref', render: (r) => <span className="mono">{r.notificationRef}</span> },
    { key: 'rec', header: 'Recipient', render: (r) => <div><strong>{r.recipientName}</strong><div className="type-footnote">{r.recipientType} · {r.recipientContactMasked}</div></div> },
    { key: 'cat', header: 'Category / Channel', render: (r) => `${r.category} · ${r.channel}` },
    { key: 'subj', header: 'Subject', render: (r) => r.subject },
    { key: 'dt', header: 'Created / Sent', render: (r) => `${r.createdDate} → ${r.sentDate ?? '—'}` },
    {
      key: 'st',
      header: 'Delivery Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.deliveryStatus)} label={r.deliveryStatus} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <Button size="sm" variant="tertiary" onClick={() => setSelectedItem(r)}>
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Inspect</span>
        </Button>
      ),
    },
  ];

  function submitComposer(e: React.FormEvent) {
    e.preventDefault();
    if (!composerForm.subject.trim() || !composerForm.body.trim()) {
      setComposerErr('Subject and message body are required.');
      return;
    }
    setComposerErr('');
    setConfirmSend(true);
  }

  async function confirmDispatch() {
    setConfirmSend(false);
    const outcome = await mutateApiResource(
      '/api/super-admin/notifications',
      'POST',
      composerForm,
      'Sending notifications requires a connected messaging delivery service.'
    );
    pushToast({
      tone: outcome.status === 'ready' ? 'success' : 'warning',
      title: outcome.status === 'ready' ? 'Notification queued for delivery' : 'Dispatch unavailable',
      description: outcome.status === 'ready' ? composerForm.subject : outcome.status === 'unavailable' ? outcome.reason : outcome.message,
    });
    setComposerOpen(false);
    setComposerForm({ recipientType: 'Organizer', category: 'System', channel: 'Email', subject: '', body: '' });
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Operations' }, { label: 'Notifications' }]}
        title="Notifications"
        subtitle="Platform delivery history, receipt metrics, failed-delivery investigation, and announcement composer (provider tokens never exposed)."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        secondaryActions={
          canExport ? (
            <Button
              variant="tertiary"
              onClick={() => {
                exportRowsToCsv('ticketwale-notifications.csv', ['Ref', 'Recipient', 'Category', 'Channel', 'Subject', 'Status'], filtered.map((n) => [n.notificationRef, n.recipientName, n.category, n.channel, n.subject, n.deliveryStatus]));
                pushToast({ tone: 'success', title: 'Notification history exported' });
              }}
            >
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export</span>
            </Button>
          ) : undefined
        }
        primaryAction={
          canCreate ? (
            <Button variant="primary" onClick={() => setComposerOpen(true)}>
              <BellPlus size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Create Notification</span>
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

      <section className="tw-card">
        <DataTable
          viewId="notifications.list"
          columns={columns}
          rows={filtered}
          rowKey={(r) => r.notificationRef}
          status={res.status}
          unavailableReason={res.unavailableReason}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          emptyTitle="No notifications found"
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search notification ref, recipient, subject, or booking/event ref..."
          enableColumnChooser
          enablePagination
          renderCard={(r) => (
            <RecordCard
              title={r.subject}
              subtitle={`${r.recipientName} (${r.recipientType}) · ${r.recipientContactMasked}`}
              badges={<StatusBadge tone={resolveStatusTone(r.deliveryStatus)} label={r.deliveryStatus} />}
              fields={[
                { label: 'Notification Ref', value: r.notificationRef, mono: true },
                { label: 'Category / Channel', value: `${r.category} · ${r.channel}` },
                { label: 'Created / Sent', value: `${r.createdDate} → ${r.sentDate ?? '—'}`, fullWidth: true },
              ]}
              actions={
                <Button size="sm" variant="tertiary" onClick={() => setSelectedItem(r)}>
                  <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Inspect</span>
                </Button>
              }
            />
          )}
          onRowClick={setSelectedItem}
        />
      </section>

      <DetailDrawer open={Boolean(selectedItem)} title={selectedItem?.subject ?? 'Notification'} subtitle={selectedItem?.notificationRef} onClose={() => setSelectedItem(null)}>
        {selectedItem && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="mini-stat"><span className="type-footnote">Recipient</span><strong>{selectedItem.recipientName} ({selectedItem.recipientContactMasked})</strong></div>
            <div className="mini-stat"><span className="type-footnote">Channel &amp; Template</span><strong>{selectedItem.channel} · {selectedItem.templateName ?? 'Standard'}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Status</span><StatusBadge tone={resolveStatusTone(selectedItem.deliveryStatus)} label={selectedItem.deliveryStatus} /></div>
            {selectedItem.contentPreview && <div className="tw-recessed type-body">{selectedItem.contentPreview}</div>}
            {selectedItem.deliveryStatus === 'Failed' && (
              <Button variant="secondary" onClick={async () => {
                await mutateApiResource(`/api/super-admin/notifications/${selectedItem.notificationRef}/retry`, 'POST', {});
                pushToast({ tone: 'info', title: 'Delivery retry requested' });
              }}>
                <RotateCw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Retry Failed Delivery</span>
              </Button>
            )}
          </div>
        )}
      </DetailDrawer>

      <DetailDrawer open={composerOpen} title="Notification Composer" subtitle="Permission-scoped audience delivery (never exposes FCM keys or secrets)" onClose={() => setComposerOpen(false)}>
        <form onSubmit={submitComposer} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <FormField id="nf-aud" label="Audience / Recipient Type">
            <SelectField
              id="nf-aud"
              searchable={false}
              value={composerForm.recipientType}
              onChange={(recipientType) => setComposerForm({ ...composerForm, recipientType })}
              options={[
                { value: 'Organizer', label: 'Organizers' },
                { value: 'Customer', label: 'Customers (Permission Scoped)' },
                { value: 'Team', label: 'Platform Team' },
                { value: 'Gate Staff', label: 'Gate Staff' },
              ]}
            />
          </FormField>
          <FormField id="nf-ch" label="Delivery Channel">
            <SelectField
              id="nf-ch"
              searchable={false}
              value={composerForm.channel}
              onChange={(channel) => setComposerForm({ ...composerForm, channel })}
              options={[
                { value: 'Email', label: 'Email' },
                { value: 'In-App', label: 'In-App' },
                { value: 'SMS', label: 'SMS' },
                { value: 'Push', label: 'Push' },
              ]}
            />
          </FormField>
          <FormField id="nf-subj" label="Subject" required>
            <TextField
              id="nf-subj"
              required
              value={composerForm.subject}
              onChange={(subject) => setComposerForm({ ...composerForm, subject })}
            />
          </FormField>
          <FormField id="nf-body" label="Message Content" required error={composerErr || undefined}>
            <TextArea
              id="nf-body"
              rows={4}
              required
              error={Boolean(composerErr)}
              value={composerForm.body}
              onChange={(body) => setComposerForm({ ...composerForm, body })}
            />
          </FormField>
          {composerForm.subject && (
            <div className="tw-recessed">
              <div className="type-caption">Live Preview</div>
              <div className="type-headline" style={{ marginTop: 4 }}>{composerForm.subject}</div>
              <p className="type-footnote" style={{ marginTop: 4 }}>{composerForm.body || 'Message body...'}</p>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
            <Button variant="tertiary" onClick={() => setComposerOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Review &amp; Send</Button>
          </div>
        </form>
      </DetailDrawer>

      <ConfirmDialog
        open={confirmSend}
        title="Confirm Notification Dispatch"
        description={`Send ${composerForm.channel} notification "${composerForm.subject}" to ${composerForm.recipientType}?`}
        confirmLabel="Dispatch Notification"
        onConfirm={() => void confirmDispatch()}
        onCancel={() => setConfirmSend(false)}
      />
    </div>
  );
}
