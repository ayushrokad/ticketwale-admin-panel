import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../../../components/ui/DataTable';
import { ModuleFilterBar, type ModuleFilterField } from '../../../components/ui/ModuleFilterBar';
import { PageHeader } from '../../../components/ui/PageHeader';
import { RecordCard } from '../../../components/ui/RecordCard';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import {
  deleteStaffAssignment,
  getStaffAssignments,
} from '../../../services/organizer/assignmentApi';
import { getOrganizerEvents } from '../../../services/organizer/eventApi';
import type { OrganizerEventRecord, StaffAssignmentRecord } from '../../../types/organizer';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS } from '../auth/organizerPermissions';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';

export function StaffAssignmentPage({
  baseUrlOverride,
  fetchImpl,
  embedded = false,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
  embedded?: boolean;
}) {
  const { token, can } = useOrganizerAuth();
  const canReadEvents = can('events');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialEventId = searchParams.get('eventId') ?? '';

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('—');

  const [events, setEvents] = useState<OrganizerEventRecord[]>([]);
  const [assignments, setAssignments] = useState<StaffAssignmentRecord[]>([]);
  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>(
    initialEventId ? { eventId: initialEventId } : {}
  );
  const [confirmRemove, setConfirmRemove] = useState<StaffAssignmentRecord | null>(null);

  const loadData = useCallback(async () => {
    setStatus('loading');
    setErrorMsg('');
    setIsUnauthorized(false);
    const [evRes, asgRes] = await Promise.all([
      canReadEvents
        ? getOrganizerEvents({ limit: 100 }, { token, baseUrlOverride, fetchImpl })
        : Promise.resolve(null),
      getStaffAssignments({ token, baseUrlOverride, fetchImpl }),
    ]);
    setLastUpdated(
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );

    const failed = [evRes && !evRes.ok ? evRes : null, !asgRes.ok ? asgRes : null].find(Boolean);
    if (failed && !failed.ok) {
      setStatus('error');
      setErrorMsg(failed.message);
      setIsUnauthorized(Boolean(failed.isUnauthorized));
      return;
    }

    const evList = evRes && evRes.ok ? evRes.data?.data ?? evRes.data?.events ?? [] : [];
    const asgList = asgRes.ok ? asgRes.data?.data ?? asgRes.data?.assignments ?? [] : [];
    setEvents(Array.isArray(evList) ? evList : []);
    setAssignments(Array.isArray(asgList) ? asgList : []);
    setStatus('ready');
  }, [token, canReadEvents, baseUrlOverride, fetchImpl]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleConfirmedRemove() {
    if (!confirmRemove) return;
    const targetId = confirmRemove.assignmentId;
    setConfirmRemove(null);
    const res = await deleteStaffAssignment(targetId, { token, baseUrlOverride, fetchImpl });
    if (!res.ok) {
      setErrorMsg(res.message);
      setIsUnauthorized(Boolean(res.isUnauthorized));
      setStatus('error');
      return;
    }
    await loadData();
  }

  const eventOptions = useMemo(() => {
    if (events.length > 0) {
      return events.map((e) => ({ value: e.id, label: e.name }));
    }
    const derived = new Map<string, string>();
    for (const a of assignments) {
      if (a.eventId && !derived.has(a.eventId)) {
        derived.set(a.eventId, a.eventName ?? a.eventId);
      }
    }
    return Array.from(derived.entries()).map(([value, label]) => ({ value, label }));
  }, [events, assignments]);

  const filterFields: ModuleFilterField[] = useMemo(
    () => [
      {
        key: 'eventId',
        label: 'Event',
        type: 'select',
        options: eventOptions,
      },
    ],
    [eventOptions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const evFilter = filterVals.eventId ?? '';
    return assignments.filter((a) => {
      if (evFilter && a.eventId !== evFilter) return false;
      if (q) {
        const hay = `${a.staffName} ${a.eventName ?? ''} ${a.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assignments, filterVals, search]);

  const createHref = filterVals.eventId
    ? `/organizer/assignments/create?eventId=${encodeURIComponent(filterVals.eventId)}`
    : '/organizer/assignments/create';

  const columns: TableColumn<StaffAssignmentRecord>[] = [
    {
      key: 'staff',
      header: 'Gate Staff',
      minWidth: 190,
      sortValue: (a) => a.staffName,
      render: (a) => (
        <div>
          <div className="tw-cell-primary">{a.staffName}</div>
          <div className="tw-cell-meta">{ORGANIZER_ROLE_LABELS[a.role] ?? a.role}</div>
        </div>
      ),
    },
    {
      key: 'event',
      header: 'Assigned Event',
      minWidth: 220,
      sortValue: (a) => a.eventName ?? a.eventId,
      render: (a) => (
        <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
          {a.eventName ?? events.find((e) => e.id === a.eventId)?.name ?? a.eventId}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: () => <StatusBadge tone="success" label="Assigned" />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (a) => (
        <div className="tw-cell-nowrap" style={{ display: 'inline-flex', gap: 'var(--space-2)' }}>
          <Button
            size="sm"
            variant="tertiary"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/organizer/assignments/${a.assignmentId}/edit`);
            }}
          >
            <ArrowRightLeft size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>Reassign</span>
          </Button>
          <Button
            size="sm"
            variant="destructive-outline"
            onClick={(e) => {
              e.stopPropagation();
              setConfirmRemove(a);
            }}
          >
            <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>Remove</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="tab-content-stack">
      {!embedded ? (
        <PageHeader
          breadcrumbs={[{ label: 'Ticketwale Operations', to: '/organizer/staff/workspace' }, { label: 'Staff Assignments' }]}
          title="Staff Assignments"
          subtitle="Manage event gate assignments for verified Gate Staff accounts."
          lastUpdated={lastUpdated}
          onRefresh={() => void loadData()}
          refreshing={status === 'loading'}
          primaryAction={
            <Link to={createHref} style={{ textDecoration: 'none' }}>
              <Button variant="primary">
                <Plus size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Assign Gate Staff</span>
              </Button>
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <div className="type-callout" style={{ color: 'var(--text-secondary)' }}>
            Assign verified Gate Staff members to specific event gates.
          </div>
          <Link to={createHref} style={{ textDecoration: 'none' }}>
            <Button variant="primary">
              <Plus size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Assign Gate Staff</span>
            </Button>
          </Link>
        </div>
      )}

      <ModuleFilterBar
        fields={filterFields}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => {
          setFilterVals({});
          setSearch('');
        }}
      />

      {status === 'error' ? (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Staff Assignments"
          message={errorMsg}
          isUnauthorized={isUnauthorized}
          onRetry={() => void loadData()}
        />
      ) : (
        <section className="tw-card">
          {status === 'loading' ? (
            <LoadingSkeleton lines={4} />
          ) : (
            <DataTable
              viewId="organizer.assignments"
              cardColumns={2}
              columns={columns}
              rows={filtered}
              rowKey={(a) => a.assignmentId}
              status={filtered.length === 0 ? 'empty' : 'ready'}
              onRefresh={() => void loadData()}
              lastUpdated={lastUpdated}
              enablePagination
              initialPageSize={10}
              searchQuery={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search staff member or event..."
              emptyTitle="No staff assignments found"
              emptyDescription="Assign a Gate Staff member to an event to authorize scanner check-ins."
              renderCard={(a) => (
                <RecordCard
                  title={a.staffName}
                  subtitle={a.eventName ?? events.find((e) => e.id === a.eventId)?.name ?? a.eventId}
                  badges={<StatusBadge tone="success" label="Assigned" />}
                  fields={[{ label: 'Role', value: ORGANIZER_ROLE_LABELS[a.role] ?? a.role }]}
                  actions={
                    <div style={{ display: 'inline-flex', gap: 'var(--space-2)' }}>
                      <Button size="sm" variant="tertiary" onClick={() => navigate(`/organizer/assignments/${a.assignmentId}/edit`)}>
                        <ArrowRightLeft size={14} /> Reassign
                      </Button>
                      <Button size="sm" variant="destructive-outline" onClick={() => setConfirmRemove(a)}>
                        <Trash2 size={14} /> Remove
                      </Button>
                    </div>
                  }
                />
              )}
            />
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(confirmRemove)}
        title="Remove Gate Staff Assignment?"
        description={`Remove ${confirmRemove?.staffName ?? 'this staff member'} from ${confirmRemove?.eventName ?? 'this event'}? They will no longer scan tickets for this event.`}
        confirmLabel="Remove Assignment"
        destructive
        onConfirm={() => void handleConfirmedRemove()}
        onCancel={() => setConfirmRemove(null)}
      />
    </div>
  );
}
