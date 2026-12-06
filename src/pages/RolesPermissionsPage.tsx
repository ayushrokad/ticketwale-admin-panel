import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, KeyRound, Plus, ShieldCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ROLE_PERMISSIONS, ROLE_PRESETS } from '../auth/permissions';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { FormField } from '../components/ui/FormField';
import { TextField } from '../components/ui/controls';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { PermissionMatrix } from '../components/ui/PermissionMatrix';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SubNavTabs, type SubNavTabItem } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { Timeline } from '../components/ui/Timeline';
import { useToast } from '../components/ui/Toast';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { mutateApiResource } from '../services/apiClient';
import type { PermissionAction, PermissionResource, PlatformRole } from '../types/auth';
import type { RoleDefinitionRecord } from '../types/entities';
import { formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface RolesResponse {
  summary?: {
    totalRoles?: number | null;
    activeRoles?: number | null;
    platformMembers?: number | null;
    customRoles?: number | null;
    recentChanges?: number | null;
  };
  items: RoleDefinitionRecord[];
}

type RoleDetailTab = 'overview' | 'matrix' | 'members' | 'history';

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'roleType', label: 'Role type', type: 'select', options: [{ value: 'System', label: 'System' }, { value: 'Custom', label: 'Custom' }] },
  { key: 'status', label: 'Status', type: 'select', options: [{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }] },
];

export function RolesPermissionsPage() {
  const { roleId } = useParams<{ roleId?: string }>();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const { pushToast } = useToast();

  const canCreate = can('roles', 'create');
  const canEdit = can('roles', 'edit');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(roleId ?? null);
  const [detailTab, setDetailTab] = useState<RoleDetailTab>('matrix');
  const [editorOpen, setEditorOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [draftMatrix, setDraftMatrix] = useState<Partial<Record<PermissionResource, PermissionAction[]>>>({});
  const [formErr, setFormErr] = useState('');
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  useEffect(() => {
    setSelectedRoleId(roleId ?? null);
  }, [roleId]);

  // Built-in client RBAC role definitions always inspectable while awaiting persisted custom roles endpoint
  const baseSystemRoles: RoleDefinitionRecord[] = useMemo(
    () =>
      (Object.keys(ROLE_PRESETS) as PlatformRole[]).map((key) => ({
        roleId: key,
        roleName: ROLE_PRESETS[key].roleLabel,
        description: `${ROLE_PRESETS[key].department} internal platform access preset`,
        roleType: 'System',
        assignedMembers: 0,
        status: 'Active',
        lastUpdated: 'Frontend Preset',
        updatedBy: 'Security Policy',
        permissions: ROLE_PERMISSIONS[key],
      })),
    []
  );

  const res = useAsyncResource<RolesResponse>(
    '/api/super-admin/roles',
    { ...filterVals, q: search },
    'Role persistence service is not connected; showing active RBAC preset policy.',
    { items: baseSystemRoles }
  );

  const roles = (res.data?.items && res.data.items.length > 0) ? res.data.items : baseSystemRoles;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles.filter((r) => {
      if (filterVals.roleType && r.roleType !== filterVals.roleType) return false;
      if (filterVals.status && r.status !== filterVals.status) return false;
      if (q) {
        const hay = `${r.roleName} ${r.description} ${r.roleId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [roles, filterVals, search]);

  const activeRole = useMemo(
    () => roles.find((r) => r.roleId === selectedRoleId) ?? null,
    [roles, selectedRoleId]
  );

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isOk = res.status === 'ready';
    return [
      { id: 'tot', label: 'Configured Roles', value: formatNumber(s?.totalRoles ?? roles.length), status: 'ready' },
      { id: 'act', label: 'Active Roles', value: formatNumber(s?.activeRoles ?? roles.filter((r) => r.status === 'Active').length), status: 'ready' },
      { id: 'mem', label: 'Platform Team Members', value: isOk && s?.platformMembers !== undefined && s?.platformMembers !== null ? formatNumber(s.platformMembers) : null, status: isOk && s?.platformMembers !== undefined ? 'ready' : 'unavailable' },
      { id: 'cust', label: 'Custom Roles', value: isOk && s?.customRoles !== undefined && s?.customRoles !== null ? formatNumber(s.customRoles) : null, status: isOk && s?.customRoles !== undefined ? 'ready' : 'unavailable' },
      { id: 'chg', label: 'Recent Changes', value: isOk && s?.recentChanges !== undefined && s?.recentChanges !== null ? formatNumber(s.recentChanges) : null, status: isOk && s?.recentChanges !== undefined ? 'ready' : 'unavailable' },
    ];
  }, [res.data, res.status, roles]);

  const countPerms = (perms: Partial<Record<PermissionResource, PermissionAction[]>>) =>
    Object.values(perms).reduce((sum, list) => sum + (list?.length ?? 0), 0);

  const columns: TableColumn<RoleDefinitionRecord>[] = [
    {
      key: 'name',
      header: 'Role Name',
      sortValue: (r) => r.roleName,
      render: (r) => (
        <div>
          <strong>{r.roleName}</strong>
          <div className="type-footnote mono">{r.roleId}</div>
        </div>
      ),
    },
    { key: 'desc', header: 'Description', render: (r) => r.description },
    { key: 'type', header: 'Type', render: (r) => <StatusBadge tone={resolveStatusTone(r.roleType)} label={r.roleType} /> },
    { key: 'cnt', header: 'Permissions', align: 'right', sortValue: (r) => countPerms(r.permissions), render: (r) => formatNumber(countPerms(r.permissions)) },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status)} label={r.status} /> },
    { key: 'upd', header: 'Last Updated', render: (r) => `${r.lastUpdated} · ${r.updatedBy}` },
    {
      key: 'act',
      header: 'Actions',
      render: (r) => (
        <Button size="sm" variant="tertiary" onClick={(e) => { e.stopPropagation(); navigate(`/roles-permissions/${r.roleId}`); }}>
          <KeyRound size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Matrix</span>
        </Button>
      ),
    },
  ];

  function toggleDraftPermission(resource: PermissionResource, action: PermissionAction) {
    setDraftMatrix((prev) => {
      const current = prev[resource] ?? [];
      const next = current.includes(action) ? current.filter((a) => a !== action) : [...current, action];
      return { ...prev, [resource]: next };
    });
  }

  function submitRoleForm(e: React.FormEvent) {
    e.preventDefault();
    if (!draftName.trim()) {
      setFormErr('Role name is required.');
      return;
    }
    if (selectedRoleId === user.role) {
      setFormErr('Security rule: Administrators cannot modify or self-escalate their own active role permissions.');
      return;
    }
    setFormErr('');
    setConfirmSaveOpen(true);
  }

  async function confirmRoleSave() {
    setConfirmSaveOpen(false);
    const outcome = await mutateApiResource(
      '/api/super-admin/roles',
      'POST',
      { roleName: draftName, description: draftDesc, permissions: draftMatrix },
      'Persisting role changes requires backend RBAC authority.'
    );
    pushToast({
      tone: outcome.status === 'ready' ? 'success' : 'warning',
      title: outcome.status === 'ready' ? 'Role saved' : 'Role update not persisted',
      description: outcome.status === 'ready' ? draftName : outcome.status === 'unavailable' ? outcome.reason : outcome.message,
    });
    setEditorOpen(false);
  }

  if (selectedRoleId && activeRole) {
    const tabs: SubNavTabItem<RoleDetailTab>[] = [
      { id: 'overview', label: 'Overview' },
      { id: 'matrix', label: 'Permission Matrix' },
      { id: 'members', label: 'Assigned Members' },
      { id: 'history', label: 'Change History' },
    ];

    return (
      <div className="tab-content-stack">
        <PageHeader
          breadcrumbs={[
            { label: 'Overview', to: '/dashboard' },
            { label: 'Roles & Permissions', to: '/roles-permissions' },
            { label: activeRole.roleName },
          ]}
          title={activeRole.roleName}
          subtitle={`${activeRole.description} · Separated strictly from Ticketwale Organizer / Admin / Gate Staff product roles.`}
          lastUpdated={res.lastUpdated}
          onRefresh={() => void res.reload()}
          secondaryActions={
            <Button variant="tertiary" onClick={() => navigate('/roles-permissions')}>
              <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>All Roles</span>
            </Button>
          }
          primaryAction={
            canEdit && activeRole.roleId !== user.role ? (
              <Button
                variant="primary"
                onClick={() => {
                  setDraftName(activeRole.roleName);
                  setDraftDesc(activeRole.description);
                  setDraftMatrix(activeRole.permissions);
                  setFormErr('');
                  setEditorOpen(true);
                }}
              >
                <KeyRound size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Edit Permissions</span>
              </Button>
            ) : undefined
          }
        />

        <SubNavTabs tabs={tabs} activeTab={detailTab} onChange={setDetailTab} ariaLabel="Role detail sections" />

        {detailTab === 'overview' && (
          <section className="tw-card">
            <div className="position-grid-2">
              <div className="mini-stat"><span className="type-footnote">Role ID</span><strong className="mono">{activeRole.roleId}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Role Type</span><strong>{activeRole.roleType}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Permission Count</span><strong className="tabular">{countPerms(activeRole.permissions)}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Security Policy</span><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><ShieldCheck size={14} strokeWidth={1.5} aria-hidden="true" /> Least-privilege · No self-escalation</span></div>
            </div>
          </section>
        )}

        {detailTab === 'matrix' && (
          <section className="tw-card">
            <h2 className="type-headline">Module Permission Matrix</h2>
            <PermissionMatrix matrix={activeRole.permissions} readOnly />
          </section>
        )}

        {detailTab === 'members' && (
          <section className="tw-card">
            <p className="type-callout">Connect the internal team service to list assigned members for {activeRole.roleName}.</p>
          </section>
        )}

        {detailTab === 'history' && (
          <section className="tw-card">
            <Timeline entries={[]} />
          </section>
        )}

        <DetailDrawer open={editorOpen} title="Edit Role Permissions" onClose={() => setEditorOpen(false)}>
          <form onSubmit={submitRoleForm} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <FormField id="rp-name" label="Role Name" required error={formErr || undefined}>
              <TextField id="rp-name" required error={Boolean(formErr)} value={draftName} onChange={setDraftName} />
            </FormField>
            <FormField id="rp-desc" label="Description">
              <TextField id="rp-desc" value={draftDesc} onChange={setDraftDesc} />
            </FormField>
            <PermissionMatrix matrix={draftMatrix} onToggle={toggleDraftPermission} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
              <Button variant="tertiary" onClick={() => setEditorOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Save Role</Button>
            </div>
          </form>
        </DetailDrawer>

        <ConfirmDialog
          open={confirmSaveOpen}
          title="Confirm Permission Matrix Change"
          description="Permission updates apply to future requests and are enforced by server-side RBAC policy."
          onConfirm={() => void confirmRoleSave()}
          onCancel={() => setConfirmSaveOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Administration' }, { label: 'Roles & Permissions' }]}
        title="Roles & Permissions"
        subtitle="Platform administrator RBAC policies across all 16 modules, strictly separated from organizer-owned roles."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        primaryAction={
          canCreate ? (
            <Button
              variant="primary"
              onClick={() => {
                setDraftName('');
                setDraftDesc('');
                setDraftMatrix({ dashboard: ['view'] });
                setFormErr('');
                setEditorOpen(true);
              }}
            >
              <Plus size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Create Role</span>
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
          viewId="roles.list"
          columns={columns}
          rows={filtered}
          rowKey={(r) => r.roleId}
          status="ready"
          emptyTitle="No roles found"
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search role name, reference, or description..."
          enablePagination
          renderCard={(r) => (
            <RecordCard
              title={r.roleName}
              subtitle={r.roleId}
              badges={
                <>
                  <StatusBadge tone={resolveStatusTone(r.roleType)} label={r.roleType} />
                  <StatusBadge tone={resolveStatusTone(r.status)} label={r.status} />
                </>
              }
              fields={[
                { label: 'Description', value: r.description, fullWidth: true },
                { label: 'Permissions', value: formatNumber(countPerms(r.permissions)), tabular: true },
                { label: 'Last Updated', value: `${r.lastUpdated} · ${r.updatedBy}` },
              ]}
              actions={
                <Button size="sm" variant="tertiary" onClick={() => navigate(`/roles-permissions/${r.roleId}`)}>
                  <KeyRound size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Matrix</span>
                </Button>
              }
            />
          )}
          onRowClick={(r) => navigate(`/roles-permissions/${r.roleId}`)}
        />
      </section>

      <DetailDrawer open={editorOpen} title="Create Custom Platform Role" onClose={() => setEditorOpen(false)}>
        <form onSubmit={submitRoleForm} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <FormField id="cr-name" label="Role Name" required error={formErr || undefined}>
            <TextField id="cr-name" required error={Boolean(formErr)} value={draftName} onChange={setDraftName} />
          </FormField>
          <FormField id="cr-desc" label="Description">
            <TextField id="cr-desc" value={draftDesc} onChange={setDraftDesc} />
          </FormField>
          <PermissionMatrix matrix={draftMatrix} onToggle={toggleDraftPermission} />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
            <Button variant="tertiary" onClick={() => setEditorOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Review &amp; Create</Button>
          </div>
        </form>
      </DetailDrawer>

      <ConfirmDialog
        open={confirmSaveOpen}
        title="Confirm Create Role"
        description={`Create custom platform role "${draftName}"?`}
        onConfirm={() => void confirmRoleSave()}
        onCancel={() => setConfirmSaveOpen(false)}
      />
    </div>
  );
}
