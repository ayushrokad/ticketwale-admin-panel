import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, Eye, ShieldAlert, UserPlus } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { FormField } from '../components/ui/FormField';
import { SelectField, TextField } from '../components/ui/controls';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SubNavTabs, type SubNavTabItem } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { Timeline } from '../components/ui/Timeline';
import { useToast } from '../components/ui/Toast';
import { derivePlatformTeamSummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { mutateApiResource } from '../services/apiClient';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import type { PlatformTeamMemberRecord } from '../types/entities';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface PlatformTeamResponse {
  summary?: {
    total?: number | null;
    active?: number | null;
    inactive?: number | null;
    pendingInvitations?: number | null;
    administrators?: number | null;
    recentAccessChanges?: number | null;
  };
  items: PlatformTeamMemberRecord[];
}

type MemberTab = 'profile' | 'permissions' | 'logins' | 'activity' | 'security';

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'role', label: 'Role', type: 'select', options: ['Super Admin', 'Platform Admin', 'Finance Manager', 'Operations Manager', 'Support Executive', 'Event Moderator'].map((r) => ({ value: r, label: r })) },
  { key: 'accountStatus', label: 'Account status', type: 'select', options: ['Active', 'Inactive', 'Pending Invitation'].map((s) => ({ value: s, label: s })) },
  { key: 'createdFrom', label: 'Created after', type: 'date' },
];

export function PlatformTeamPage() {
  const { memberId } = useParams<{ memberId?: string }>();
  const navigate = useNavigate();
  const { can } = useAuth();
  const { pushToast } = useToast();

  const canCreate = can('team', 'create');
  const canManage = can('team', 'manage');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedRef, setSelectedRef] = useState<string | null>(memberId ?? null);
  const [detailTab, setDetailTab] = useState<MemberTab>('profile');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', roleLabel: 'Operations Manager', scope: 'Global' });
  const [formErr, setFormErr] = useState('');
  const [confirmState, setConfirmState] = useState<{ title: string; desc: string; destructive?: boolean; run: () => Promise<void> } | null>(null);

  useEffect(() => {
    setSelectedRef(memberId ?? null);
  }, [memberId]);

  const res = useAsyncResource<PlatformTeamResponse>(
    '/api/super-admin/platform-team',
    { ...filterVals, q: search },
    'Internal platform team directory source is not connected.',
    { items: [] }
  );

  const items = res.data?.items ?? [];

  useEffect(() => {
    if (res.status !== 'ready' || items.length === 0) return;
    registerSearchableRecords(
      items.map((m) => ({
        id: m.teamRef,
        category: 'Platform Team',
        title: m.fullName,
        identifier: m.teamRef,
        meta: `${m.roleLabel} · ${m.accountStatus}`,
        path: `/platform-team/${m.teamRef}`,
      }))
    );
  }, [items, res.status]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((m) => {
      if (filterVals.role && m.roleLabel !== filterVals.role) return false;
      if (filterVals.accountStatus && m.accountStatus !== filterVals.accountStatus) return false;
      if (q) {
        const hay = `${m.fullName} ${m.email} ${m.teamRef} ${m.roleLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const selectedMember = useMemo(
    () => items.find((m) => m.teamRef === selectedRef) ?? null,
    [items, selectedRef]
  );

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk ? derivePlatformTeamSummary(items) : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const total = pick(s?.total, d?.total);
    const active = pick(s?.active, d?.active);
    const inactive = pick(s?.inactive, d?.inactive);
    const pendingInv = pick(s?.pendingInvitations, d?.pendingInvitations);
    const admins = pick(s?.administrators, d?.administrators);
    const recentChg = s?.recentAccessChanges;

    return [
      { id: 'tot', label: 'Total Members', value: fmt(total), status: st(total) },
      { id: 'act', label: 'Active Accounts', value: fmt(active), status: st(active) },
      { id: 'inact', label: 'Inactive Accounts', value: fmt(inactive), status: st(inactive) },
      { id: 'pend', label: 'Pending Invitations', value: fmt(pendingInv), status: st(pendingInv) },
      { id: 'adm', label: 'Administrators', value: fmt(admins), status: st(admins) },
      { id: 'chg', label: 'Recent Access Changes', value: fmt(recentChg), status: st(recentChg) },
    ];
  }, [items, res.data, res.status]);

  const columns: TableColumn<PlatformTeamMemberRecord>[] = [
    {
      key: 'name',
      header: 'Team Member',
      sortValue: (r) => r.fullName,
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <div className="tw-avatar" aria-hidden="true">
            {r.fullName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <strong>{r.fullName}</strong>
            <div className="type-footnote mono">{r.teamRef}</div>
          </div>
        </div>
      ),
    },
    { key: 'email', header: 'Email', render: (r) => r.email },
    { key: 'role', header: 'Platform Role', render: (r) => <StatusBadge tone="info" label={r.roleLabel} /> },
    { key: 'status', header: 'Account Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.accountStatus)} label={r.accountStatus} /> },
    { key: 'lastLogin', header: 'Last Login', render: (r) => r.lastLogin ?? 'Never' },
    { key: 'created', header: 'Created Date', sortValue: (r) => r.createdDate, render: (r) => r.createdDate },
    { key: 'perms', header: 'Permission Summary', render: (r) => r.permissionSummary },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <Button size="sm" variant="tertiary" onClick={(e) => { e.stopPropagation(); navigate(`/platform-team/${r.teamRef}`); }}>
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Manage</span>
        </Button>
      ),
    },
  ];

  function handleExport() {
    exportRowsToCsv(
      'ticketwale-platform-team.csv',
      ['Team Ref', 'Full Name', 'Email', 'Role', 'Status', 'Last Login', 'Created Date'],
      filteredItems.map((m) => [m.teamRef, m.fullName, m.email, m.roleLabel, m.accountStatus, m.lastLogin ?? 'Never', m.createdDate])
    );
    pushToast({ tone: 'success', title: 'Platform team directory exported' });
  }

  function submitInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setFormErr('Full name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFormErr('Enter a valid work email address.');
      return;
    }
    if (items.some((m) => m.email.toLowerCase() === form.email.trim().toLowerCase())) {
      setFormErr('An account with this email already exists in the loaded team directory.');
      return;
    }
    setFormErr('');
    setConfirmState({
      title: 'Send Platform Team Invitation',
      desc: `Invite ${form.fullName} (${form.email}) as internal ${form.roleLabel}.`,
      run: async () => {
        const outcome = await mutateApiResource(
          '/api/super-admin/platform-team/invite',
          'POST',
          form,
          'Sending invitations requires a connected identity & team backend.'
        );
        pushToast({
          tone: outcome.status === 'ready' ? 'success' : 'warning',
          title: outcome.status === 'ready' ? 'Invitation sent' : 'Invitation not dispatched',
          description: outcome.status === 'ready' ? form.email : outcome.status === 'unavailable' ? outcome.reason : outcome.message,
        });
        setInviteOpen(false);
      },
    });
  }

  if (selectedRef) {
    const tabs: SubNavTabItem<MemberTab>[] = [
      { id: 'profile', label: 'Profile' },
      { id: 'permissions', label: 'Role & Permissions' },
      { id: 'logins', label: 'Login History' },
      { id: 'activity', label: 'Activity History' },
      { id: 'security', label: 'Security' },
    ];

    return (
      <div className="tab-content-stack">
        <PageHeader
          breadcrumbs={[
            { label: 'Overview', to: '/dashboard' },
            { label: 'Platform Team', to: '/platform-team' },
            { label: selectedMember?.fullName ?? selectedRef },
          ]}
          title={selectedMember?.fullName ?? `Team Member ${selectedRef}`}
          subtitle="Internal Ticketwale platform administrator account (separate from organizer-managed event staff)."
          lastUpdated={res.lastUpdated}
          onRefresh={() => void res.reload()}
          secondaryActions={
            <Button variant="tertiary" onClick={() => navigate('/platform-team')}>
              <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>All Members</span>
            </Button>
          }
          primaryAction={
            canManage && selectedMember ? (
              <Button
                variant="destructive-outline"
                onClick={() =>
                  setConfirmState({
                    title: 'Revoke Active Sessions',
                    desc: `Force sign-out across all active sessions for ${selectedMember.fullName}?`,
                    destructive: true,
                    run: async () => {
                      await mutateApiResource(`/api/super-admin/platform-team/${selectedMember.teamRef}/revoke-sessions`, 'POST', {});
                      pushToast({ tone: 'info', title: 'Session revocation submitted' });
                    },
                  })
                }
              >
                <ShieldAlert size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Revoke Sessions</span>
              </Button>
            ) : undefined
          }
        />

        <SubNavTabs tabs={tabs} activeTab={detailTab} onChange={setDetailTab} ariaLabel="Team member tabs" />

        {!selectedMember ? (
          <section className="tw-card">
            <h2 className="type-headline">Member Details</h2>
            <p className="type-callout">Connect the internal team service to inspect profile and security history for {selectedRef}.</p>
          </section>
        ) : (
          <section className="tw-card">
            {detailTab === 'profile' && (
              <div className="position-grid-2">
                <div className="mini-stat"><span className="type-footnote">Team Reference</span><strong className="mono">{selectedMember.teamRef}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Email</span><strong>{selectedMember.email}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Role</span><StatusBadge tone="info" label={selectedMember.roleLabel} /></div>
                <div className="mini-stat"><span className="type-footnote">Scope</span><strong>{selectedMember.scope}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Account Status</span><StatusBadge tone={resolveStatusTone(selectedMember.accountStatus)} label={selectedMember.accountStatus} /></div>
                <div className="mini-stat"><span className="type-footnote">Last Login</span><strong>{selectedMember.lastLogin ?? 'Never'}</strong></div>
              </div>
            )}
            {detailTab === 'permissions' && (
              <div className="tw-recessed type-callout">{selectedMember.permissionSummary}</div>
            )}
            {(detailTab === 'logins' || detailTab === 'activity' || detailTab === 'security') && (
              <Timeline entries={[]} />
            )}
          </section>
        )}

        <ConfirmDialog
          open={Boolean(confirmState)}
          title={confirmState?.title ?? 'Confirm'}
          description={confirmState?.desc ?? ''}
          destructive={confirmState?.destructive}
          onConfirm={() => {
            const fn = confirmState?.run;
            setConfirmState(null);
            if (fn) void fn();
          }}
          onCancel={() => setConfirmState(null)}
        />
      </div>
    );
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Operations' }, { label: 'Platform Team' }]}
        title="Platform Team"
        subtitle="Internal Ticketwale administrative staff, role assignments, invitations, and session security (strictly separate from organizer staff)."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        secondaryActions={
          <Button variant="tertiary" onClick={handleExport}>
            <Download size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Export</span>
          </Button>
        }
        primaryAction={
          canCreate ? (
            <Button variant="primary" onClick={() => setInviteOpen(true)}>
              <UserPlus size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Invite Member</span>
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
          viewId="platform-team.list"
          columns={columns}
          rows={filteredItems}
          rowKey={(r) => r.teamRef}
          status={res.status}
          unavailableReason={res.unavailableReason}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          emptyTitle="No platform team members found"
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search name, email, or team reference..."
          enableColumnChooser
          enablePagination
          renderCard={(r) => (
            <RecordCard
              leading={
                <div className="tw-avatar" aria-hidden="true">
                  {r.fullName.slice(0, 2).toUpperCase()}
                </div>
              }
              title={r.fullName}
              subtitle={`${r.teamRef} · ${r.email}`}
              badges={
                <>
                  <StatusBadge tone="info" label={r.roleLabel} />
                  <StatusBadge tone={resolveStatusTone(r.accountStatus)} label={r.accountStatus} />
                </>
              }
              fields={[
                { label: 'Last Login', value: r.lastLogin ?? 'Never' },
                { label: 'Created Date', value: r.createdDate },
                { label: 'Permission Summary', value: r.permissionSummary, fullWidth: true },
              ]}
              actions={
                <Button size="sm" variant="tertiary" onClick={() => navigate(`/platform-team/${r.teamRef}`)}>
                  <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Manage</span>
                </Button>
              }
            />
          )}
          onRowClick={(r) => navigate(`/platform-team/${r.teamRef}`)}
        />
      </section>

      <DetailDrawer open={inviteOpen} title="Invite Platform Team Member" subtitle="Internal Super Admin access only" onClose={() => setInviteOpen(false)}>
        <form onSubmit={submitInvite} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <FormField id="pt-name" label="Full Name" required>
            <TextField id="pt-name" required value={form.fullName} onChange={(fullName) => setForm({ ...form, fullName })} />
          </FormField>
          <FormField id="pt-email" label="Work Email" required error={formErr || undefined}>
            <TextField id="pt-email" type="email" required error={Boolean(formErr)} value={form.email} onChange={(email) => setForm({ ...form, email })} />
          </FormField>
          <FormField id="pt-role" label="Assigned Platform Role">
            <SelectField
              id="pt-role"
              searchable={false}
              value={form.roleLabel}
              onChange={(roleLabel) => setForm({ ...form, roleLabel })}
              options={[
                { value: 'Platform Admin', label: 'Platform Admin' },
                { value: 'Finance Manager', label: 'Finance Manager' },
                { value: 'Operations Manager', label: 'Operations Manager' },
                { value: 'Support Executive', label: 'Support Executive' },
                { value: 'Event Moderator', label: 'Event Moderator' },
              ]}
            />
          </FormField>
          <FormField id="pt-scope" label="Access Scope">
            <SelectField
              id="pt-scope"
              searchable={false}
              value={form.scope}
              onChange={(scope) => setForm({ ...form, scope })}
              options={[
                { value: 'Global', label: 'Global Platform' },
                { value: 'Regional', label: 'Regional Scope' },
                { value: 'Finance Only', label: 'Finance Department' },
              ]}
            />
          </FormField>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
            <Button variant="tertiary" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Send Invitation</Button>
          </div>
        </form>
      </DetailDrawer>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? 'Confirm'}
        description={confirmState?.desc ?? ''}
        destructive={confirmState?.destructive}
        onConfirm={() => {
          const fn = confirmState?.run;
          setConfirmState(null);
          if (fn) void fn();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
