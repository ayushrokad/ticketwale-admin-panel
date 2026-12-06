import { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { FormField } from '../components/ui/FormField';
import { Switch, TextArea } from '../components/ui/controls';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { EmptyState } from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { useToast } from '../components/ui/Toast';
import { deriveSupportSummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { mutateApiResource } from '../services/apiClient';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import type { SupportConversationRecord } from '../types/entities';
import { formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface SupportResponse {
  summary?: {
    total?: number | null;
    open?: number | null;
    unassigned?: number | null;
    assignedToMe?: number | null;
    waitingResponse?: number | null;
    resolved?: number | null;
  };
  items: SupportConversationRecord[];
}

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'status', label: 'Status', type: 'select', options: ['Open', 'Unassigned', 'Waiting Response', 'Resolved', 'Escalated'].map((s) => ({ value: s, label: s })) },
  { key: 'priority', label: 'Priority', type: 'select', options: ['Urgent', 'High', 'Normal', 'Low'].map((p) => ({ value: p, label: p })) },
  { key: 'userType', label: 'User type', type: 'select', options: [{ value: 'Customer', label: 'Customer' }, { value: 'Organizer', label: 'Organizer' }] },
  { key: 'agent', label: 'Assigned agent', type: 'text', placeholder: 'Agent name' },
];

export function SupportChatsPage() {
  const { can } = useAuth();
  const { pushToast } = useToast();
  const canManage = can('support', 'manage');
  const canEdit = can('support', 'edit');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [confirmState, setConfirmState] = useState<{ title: string; desc: string; nextStatus: SupportConversationRecord['status'] } | null>(null);

  const res = useAsyncResource<SupportResponse>(
    '/api/super-admin/support/conversations',
    { ...filterVals, q: search },
    'Support & chat service is not connected.',
    { items: [] }
  );

  const items = res.data?.items ?? [];

  useEffect(() => {
    if (res.status !== 'ready' || items.length === 0) return;
    registerSearchableRecords(
      items.map((c) => ({
        id: c.conversationRef,
        category: 'Support Conversations',
        title: c.subject,
        identifier: c.conversationRef,
        meta: `${c.userName} · ${c.status}`,
        path: '/support',
      }))
    );
  }, [items, res.status]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((c) => {
      if (filterVals.status && c.status !== filterVals.status) return false;
      if (filterVals.priority && c.priority !== filterVals.priority) return false;
      if (filterVals.userType && c.userType !== filterVals.userType) return false;
      if (filterVals.agent && !(c.assignedAgent ?? 'Unassigned').toLowerCase().includes(filterVals.agent.trim().toLowerCase())) {
        return false;
      }
      if (q) {
        const hay = `${c.conversationRef} ${c.userName} ${c.subject} ${c.contactMasked} ${c.linkedBookingRef ?? ''} ${c.linkedEventTitle ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const activeConversation = useMemo(
    () => filtered.find((c) => c.conversationRef === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId]
  );

  const columns: TableColumn<SupportConversationRecord>[] = [
    {
      key: 'subject',
      header: 'Conversation',
      sortValue: (c) => c.subject,
      render: (c) => (
        <div>
          <strong>{c.subject}</strong>
          <div className="type-footnote mono">
            {c.conversationRef} · {c.category}
          </div>
        </div>
      ),
    },
    {
      key: 'requester',
      header: 'Requester',
      sortValue: (c) => c.userName,
      render: (c) => (
        <div>
          <strong>{c.userName}</strong>
          <div className="type-footnote">
            {c.userType} · {c.contactMasked}
          </div>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (c) => <StatusBadge tone={resolveStatusTone(c.priority, 'support')} label={c.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <StatusBadge tone={resolveStatusTone(c.status, 'support')} label={c.status} />,
    },
    {
      key: 'agent',
      header: 'Assigned Agent',
      render: (c) => c.assignedAgent ?? 'Unassigned',
    },
    {
      key: 'booking',
      header: 'Linked Booking',
      defaultHidden: true,
      render: (c) => <span className="mono">{c.linkedBookingRef ?? '—'}</span>,
    },
    {
      key: 'updated',
      header: 'Last Updated',
      sortValue: (c) => c.lastUpdated,
      render: (c) => c.lastUpdated,
    },
    {
      key: 'actions',
      header: 'Thread',
      render: (c) => {
        const isActive = activeConversation?.conversationRef === c.conversationRef;
        return (
          <Button
            size="sm"
            variant={isActive ? 'secondary' : 'tertiary'}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedId(c.conversationRef);
            }}
          >
            <MessageSquare size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>{isActive ? 'Selected' : 'Open Thread'}</span>
          </Button>
        );
      },
    },
  ];

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk ? deriveSupportSummary(items) : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const total = pick(s?.total, d?.total);
    const open = pick(s?.open, d?.open);
    const unassigned = pick(s?.unassigned, d?.unassigned);
    const mine = s?.assignedToMe;
    const wait = pick(s?.waitingResponse, d?.waitingResponse);
    const resolved = pick(s?.resolved, d?.resolved);

    return [
      { id: 'tot', label: 'Total Conversations', value: fmt(total), status: st(total) },
      { id: 'open', label: 'Open', value: fmt(open), status: st(open) },
      { id: 'unass', label: 'Unassigned', value: fmt(unassigned), status: st(unassigned) },
      { id: 'mine', label: 'Assigned to Me', value: fmt(mine), status: st(mine) },
      { id: 'wait', label: 'Waiting Response', value: fmt(wait), status: st(wait) },
      { id: 'res', label: 'Resolved', value: fmt(resolved), status: st(resolved) },
    ];
  }, [items, res.data, res.status]);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConversation || !replyText.trim()) return;
    const outcome = await mutateApiResource(
      `/api/super-admin/support/conversations/${activeConversation.conversationRef}/messages`,
      'POST',
      { body: replyText.trim(), internalNote: isInternalNote },
      'Sending support replies requires a connected support inbox provider.'
    );
    pushToast({
      tone: outcome.status === 'ready' ? 'success' : 'warning',
      title: outcome.status === 'ready' ? (isInternalNote ? 'Internal note saved' : 'Reply sent') : 'Message not sent',
      description: outcome.status === 'ready' ? activeConversation.conversationRef : outcome.status === 'unavailable' ? outcome.reason : outcome.message,
    });
    setReplyText('');
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Operations' }, { label: 'Support & Chats' }]}
        title="Support & Chats"
        subtitle="Manage customer and organizer support conversations with linked booking, event, payment, and escalation controls."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
      />

      <SummaryKpiGrid metrics={kpis} />

      <ModuleFilterBar
        fields={FILTER_FIELDS}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilterVals({})}
      />

      <section className="tw-card" aria-label="Conversation inbox directory">
        <DataTable
          viewId="support.conversations"
          cardColumns={2}
          columns={columns}
          rows={filtered}
          rowKey={(c) => c.conversationRef}
          status={res.status}
          unavailableReason={res.unavailableReason}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          emptyTitle="No conversations found"
          emptyDescription="No support tickets match the active filters."
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search ref, requester, subject, or booking ref..."
          enableColumnChooser
          enablePagination
          onRowClick={(c) => setSelectedId(c.conversationRef)}
          renderCard={(c) => {
            const isActive = activeConversation?.conversationRef === c.conversationRef;
            return (
              <RecordCard
                title={c.subject}
                subtitle={`${c.conversationRef} · ${c.category}`}
                badges={
                  <>
                    <StatusBadge tone={resolveStatusTone(c.priority, 'support')} label={c.priority} />
                    <StatusBadge tone={resolveStatusTone(c.status, 'support')} label={c.status} />
                  </>
                }
                fields={[
                  { label: 'Requester', value: `${c.userName} (${c.userType})` },
                  { label: 'Contact', value: c.contactMasked, tabular: true },
                  { label: 'Assigned Agent', value: c.assignedAgent ?? 'Unassigned' },
                  { label: 'Linked Booking', value: c.linkedBookingRef ?? '—', mono: true },
                  { label: 'Linked Event', value: c.linkedEventTitle ?? '—', fullWidth: true },
                  { label: 'Last Message', value: c.lastMessage, fullWidth: true },
                ]}
                footerMeta={`Updated ${c.lastUpdated}`}
                actions={
                  <Button
                    size="sm"
                    variant={isActive ? 'secondary' : 'tertiary'}
                    onClick={() => setSelectedId(c.conversationRef)}
                  >
                    <MessageSquare size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>{isActive ? 'Selected' : 'Open Thread'}</span>
                  </Button>
                }
              />
            );
          }}
        />
      </section>

      <div className="grid-split-8-4">
        {/* Thread & Composer */}
        <section className="tw-card" aria-label="Conversation message thread">
          <h2 className="type-headline">{activeConversation ? activeConversation.subject : 'Conversation Thread'}</h2>
          {!activeConversation ? (
            <EmptyState title="No conversation selected" description="Select a conversation thread or connect a live support provider." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', flex: 1 }}>
              <div className="feed-list">
                {(activeConversation.messages ?? []).length === 0 ? (
                  <div className="tw-recessed type-footnote">Last message: {activeConversation.lastMessage}</div>
                ) : (
                  (activeConversation.messages ?? []).map((m) => (
                    <div key={m.id} className="feed-item">
                      <div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <strong className="type-callout" style={{ color: 'var(--text-primary)' }}>{m.sender}</strong>
                          {m.internalNote && <StatusBadge tone="warning" label="Internal Note" />}
                        </div>
                        <p className="type-body">{m.body}</p>
                      </div>
                      <span className="type-footnote tabular">{m.timestamp}</span>
                    </div>
                  ))
                )}
              </div>

              {(canEdit || canManage) && (
                <form onSubmit={sendReply} className="tw-separator-top" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: 'auto' }}>
                  <Switch
                    checked={isInternalNote}
                    onChange={setIsInternalNote}
                    label={<span className="type-footnote">Post as internal note (hidden from requester)</span>}
                  />
                  <FormField id="sup-reply" label="Message">
                    <TextArea
                      id="sup-reply"
                      rows={3}
                      value={replyText}
                      onChange={setReplyText}
                      placeholder="Type a response or internal investigation note..."
                    />
                  </FormField>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button type="submit" variant="primary" disabled={!replyText.trim()}>
                      <Send size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>{isInternalNote ? 'Save Note' : 'Send Reply'}</span>
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>

        {/* User & Linked Context */}
        <section className="tw-card" aria-label="Linked customer and booking details">
          <h2 className="type-headline">Context &amp; Controls</h2>
          {!activeConversation ? (
            <p className="type-footnote">User profile, linked booking, event, payment status, and resolution controls appear when a conversation is active.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div className="mini-stat"><span className="type-footnote">Requester</span><strong>{activeConversation.userName} ({activeConversation.userType})</strong></div>
              <div className="mini-stat"><span className="type-footnote">Contact</span><strong className="tabular">{activeConversation.contactMasked}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Assigned Agent</span><strong>{activeConversation.assignedAgent ?? 'Unassigned'}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Linked Booking</span><strong className="mono">{activeConversation.linkedBookingRef ?? '—'}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Linked Event</span><strong>{activeConversation.linkedEventTitle ?? '—'}</strong></div>
              {canManage && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  <Button variant="secondary" onClick={() => setConfirmState({ title: 'Resolve Conversation', desc: 'Mark this support thread as resolved.', nextStatus: 'Resolved' })}>Resolve</Button>
                  <Button variant="tertiary" onClick={() => setConfirmState({ title: 'Escalate Conversation', desc: 'Escalate this thread to senior operations.', nextStatus: 'Escalated' })}>Escalate</Button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? 'Confirm'}
        description={confirmState?.desc ?? ''}
        onConfirm={async () => {
          const next = confirmState?.nextStatus;
          setConfirmState(null);
          if (activeConversation && next) {
            await mutateApiResource(`/api/super-admin/support/conversations/${activeConversation.conversationRef}`, 'PATCH', { status: next });
            pushToast({ tone: 'info', title: `Updated status to ${next}` });
          }
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
