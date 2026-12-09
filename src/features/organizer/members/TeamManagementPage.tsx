import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Plus } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { DataTable, type TableColumn } from '../../../components/ui/DataTable';
import { PageHeader } from '../../../components/ui/PageHeader';
import { RecordCard } from '../../../components/ui/RecordCard';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SubNavTabs } from '../../../components/ui/SubNavTabs';
import { SegmentedControl } from '../../../components/ui/controls';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import { getSubordinateMembers } from '../../../services/organizer/memberApi';
import type { OrganizerTeamMember } from '../../../types/organizer';
import { exportRowsToCsv } from '../../../utils/exportCsv';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS } from '../auth/organizerPermissions';
import { StaffAssignmentPage } from '../assignments/StaffAssignmentPage';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';

export function TeamManagementPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { user, token, can } = useOrganizerAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = user?.role ?? 'gate_staff';
  const canAssignments = can('assignments');
  const sectionTab =
    canAssignments && searchParams.get('tab') === 'assignments' ? 'assignments' : 'directory';

  const tabs: Array<'all' | 'admin' | 'sub_admin' | 'gate_staff'> =
    role === 'organizer'
      ? ['all', 'admin', 'sub_admin', 'gate_staff']
      : role === 'admin'
        ? ['all', 'sub_admin', 'gate_staff']
        : ['gate_staff'];

  const [activeTab, setActiveTab] = useState<'all' | 'admin' | 'sub_admin' | 'gate_staff'>(tabs[0]);
  const [search, setSearch] = useState('');
  const [members, setMembers] = useState<OrganizerTeamMember[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [lastUpdated, setLastUpdated] = useState('—');
  const [listError, setListError] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const loadMembers = useCallback(async () => {
    setStatus('loading');
    setListError('');
    setIsUnauthorized(false);
    const res = await getSubordinateMembers({ token, baseUrlOverride, fetchImpl });
    setLastUpdated(
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
    if (!res.ok) {
      setStatus(res.isUnavailable ? 'unavailable' : 'error');
      setListError(res.message);
      setIsUnauthorized(Boolean(res.isUnauthorized));
      return;
    }
    const list = res.data?.data ?? res.data?.users ?? [];
    setMembers(Array.isArray(list) ? list : []);
    setStatus('ready');
  }, [token, baseUrlOverride, fetchImpl]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const permittedMembers = useMemo(
    () =>
      members.filter((m) =>
        role === 'organizer'
          ? m.role === 'admin' || m.role === 'sub_admin' || m.role === 'gate_staff'
          : role === 'admin'
            ? m.role === 'sub_admin' || m.role === 'gate_staff'
            : m.role === 'gate_staff'
      ),
    [members, role]
  );

  const visibleMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return permittedMembers.filter((m) => {
      if (activeTab !== 'all' && m.role !== activeTab) return false;
      if (q && !`${m.name} ${m.email} ${m.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [permittedMembers, activeTab, search]);

  const memberColumns: TableColumn<OrganizerTeamMember>[] = [
    {
      key: 'name',
      header: 'Member',
      minWidth: 210,
      sortValue: (m) => m.name,
      render: (m) => (
        <div>
          <div className="tw-cell-primary">{m.name}</div>
          <div className="tw-cell-meta">{m.email}</div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortValue: (m) => m.role,
      render: (m) => <span className="tw-cell-nowrap">{ORGANIZER_ROLE_LABELS[m.role] ?? m.role}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (m) => <span className="mono tw-cell-nowrap">{m.phone || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (m) => m.status,
      render: (m) => <StatusBadge {...resolveModuleStatus('team', m.status)} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (m) => (
        <Button
          size="sm"
          variant="tertiary"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/organizer/staff/workspace/${m.id}`);
          }}
        >
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Manage</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Ticketwale Operations', to: '/organizer/dashboard' }, { label: 'Team' }]}
        title="Team"
        subtitle="Create subordinate accounts, reset credentials, and manage event Gate Staff assignments."
        lastUpdated={sectionTab === 'directory' ? lastUpdated : undefined}
        onRefresh={sectionTab === 'directory' ? () => void loadMembers() : undefined}
        refreshing={sectionTab === 'directory' && status === 'loading'}
        primaryAction={
          sectionTab === 'directory' ? (
            <Link to="/organizer/staff/workspace/create" style={{ textDecoration: 'none' }}>
              <Button variant="primary">
                <Plus size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Add Member</span>
              </Button>
            </Link>
          ) : undefined
        }
      />

      {canAssignments && (
        <SubNavTabs
          tabs={[
            { id: 'directory', label: 'Team Directory' },
            { id: 'assignments', label: 'Staff Assignments' },
          ]}
          activeTab={sectionTab}
          onChange={(tab) => setSearchParams({ tab }, { replace: true })}
          ariaLabel="Team workspace tabs"
        />
      )}

      {sectionTab === 'assignments' ? (
        <StaffAssignmentPage embedded baseUrlOverride={baseUrlOverride} fetchImpl={fetchImpl} />
      ) : (
        <>
          {tabs.length > 1 && (
            <SegmentedControl<'all' | 'admin' | 'sub_admin' | 'gate_staff'>
              ariaLabel="Team roles"
              value={activeTab}
              onChange={setActiveTab}
              options={tabs.map((tab) => ({
                value: tab,
                label: tab === 'all' ? 'All Roles' : ORGANIZER_ROLE_LABELS[tab],
              }))}
            />
          )}

          {(status === 'error' || status === 'unavailable') && (
            <OrganizerStatusAlert
              status={status}
              title="Unable to Load Team Directory"
              message={listError}
              isUnauthorized={isUnauthorized}
              onRetry={() => void loadMembers()}
            />
          )}

          {status !== 'error' && status !== 'unavailable' && (
            <section className="tw-card">
              {status === 'loading' ? (
                <LoadingSkeleton lines={4} />
              ) : (
                <DataTable
                  viewId="organizer.team"
                  cardColumns={2}
                  columns={memberColumns}
                  rows={visibleMembers}
                  rowKey={(m) => m.id}
                  status={visibleMembers.length === 0 ? 'empty' : 'ready'}
                  onRetry={() => void loadMembers()}
                  onRefresh={() => void loadMembers()}
                  lastUpdated={lastUpdated}
                  enableColumnChooser
                  enablePagination
                  initialPageSize={10}
                  searchQuery={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search member name, email, or phone..."
                  onExport={
                    visibleMembers.length > 0
                      ? () =>
                          exportRowsToCsv(
                            'ticketwale-organizer-team.csv',
                            ['Name', 'Email', 'Role', 'Phone', 'Status'],
                            visibleMembers.map((m) => [m.name, m.email, m.role, m.phone, m.status])
                          )
                      : undefined
                  }
                  emptyTitle="No team members found"
                  emptyDescription="Create a subordinate member or change the role filter."
                  onRowClick={(m) => navigate(`/organizer/staff/workspace/${m.id}`)}
                  renderCard={(m) => {
                    const badge = resolveModuleStatus('team', m.status);
                    return (
                      <RecordCard
                        title={m.name}
                        subtitle={m.email}
                        badges={<StatusBadge tone={badge.tone} label={badge.label} />}
                        fields={[
                          { label: 'Role', value: ORGANIZER_ROLE_LABELS[m.role] ?? m.role },
                          { label: 'Phone', value: m.phone || '—', mono: true },
                        ]}
                        onClick={() => navigate(`/organizer/staff/workspace/${m.id}`)}
                        actions={
                          <Button size="sm" variant="tertiary" onClick={() => navigate(`/organizer/staff/workspace/${m.id}`)}>
                            <Eye size={14} strokeWidth={1.5} aria-hidden="true" /> Manage
                          </Button>
                        }
                      />
                    );
                  }}
                />
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
