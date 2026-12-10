import { useCallback, useEffect, useState } from 'react';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { DataTable, type TableColumn } from '../../../components/ui/DataTable';
import { MotionModalContent } from '../../../components/motion';
import { FormField } from '../../../components/ui/FormField';
import { RecordCard } from '../../../components/ui/RecordCard';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { TextField } from '../../../components/ui/controls';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import { deleteEventZone, getEventZones } from '../../../services/organizer/zoneApi';
import type { EventZoneRecord } from '../../../types/organizer';
import { formatNumber } from '../../../utils/formatters';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';

export function ZonesSection({
  eventId,
  bookingStarted = false,
  baseUrlOverride,
  fetchImpl,
  onZonesUpdated,
}: {
  eventId: string;
  bookingStarted?: boolean;
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
  onZonesUpdated?: (zones: EventZoneRecord[]) => void;
}) {
  const { token, can } = useOrganizerAuth();
  const [zones, setZones] = useState<EventZoneRecord[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('—');
  const [search, setSearch] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<EventZoneRecord | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadZones = useCallback(async () => {
    if (!eventId) return;
    setStatus('loading');
    setErrorMsg('');
    setIsUnauthorized(false);
    const res = await getEventZones(eventId, { token, baseUrlOverride, fetchImpl });
    setLastUpdated(
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
    if (!res.ok) {
      setStatus('error');
      setErrorMsg(res.message);
      setIsUnauthorized(Boolean(res.isUnauthorized));
      return;
    }
    const list = res.data?.data ?? res.data?.zones ?? [];
    const normalized = Array.isArray(list) ? list : [];
    setZones(normalized);
    onZonesUpdated?.(normalized);
    setStatus('ready');
  }, [eventId, token, baseUrlOverride, fetchImpl, onZonesUpdated]);

  useEffect(() => {
    void loadZones();
  }, [loadZones]);

  async function handleConfirmDeleteZone() {
    if (!deleteTarget || deleting) return;
    if (!deletePassword) {
      setDeleteError('Manager password is required to delete a zone.');
      return;
    }
    setDeleteError('');
    setDeleting(true);
    try {
      const res = await deleteEventZone(deleteTarget.id, deletePassword, {
        token,
        baseUrlOverride,
        fetchImpl,
      });
      if (!res.ok) {
        setDeleteError(res.message);
        return;
      }
      setDeleteTarget(null);
      setDeletePassword('');
      await loadZones();
    } finally {
      setDeleting(false);
    }
  }

  const filteredZones = zones.filter((z) =>
    z.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const columns: TableColumn<EventZoneRecord>[] = [
    {
      key: 'name',
      header: 'Zone & Description',
      minWidth: 200,
      sortValue: (z) => z.name,
      render: (z) => (
        <div>
          <div className="tw-cell-primary">{z.name}</div>
          <div className="tw-cell-meta">{z.description || `${z.categories?.length ?? 0} ticket categories`}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (z) => z.status ?? 'active',
      render: (z) => <StatusBadge {...resolveModuleStatus('ticket', z.status ?? 'active')} />,
    },
    {
      key: 'cap',
      header: 'Capacity / Sold',
      align: 'right',
      sortValue: (z) => z.totalCapacity,
      render: (z) => (
        <span className="tabular tw-cell-nowrap">
          {formatNumber(z.ticketsSold)} / {formatNumber(z.totalCapacity)}
        </span>
      ),
    },
    {
      key: 'avail',
      header: 'Available',
      align: 'right',
      sortValue: (z) => z.availableTickets,
      render: (z) => <span className="tabular tw-cell-nowrap">{formatNumber(z.availableTickets)}</span>,
    },
    {
      key: 'hold',
      header: 'On Hold',
      align: 'right',
      sortValue: (z) => z.ticketsOnHold,
      render: (z) => <span className="tabular tw-cell-nowrap">{formatNumber(z.ticketsOnHold)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (z) => (
        <div className="tw-cell-nowrap" style={{ display: 'inline-flex', gap: 'var(--space-2)' }}>
          {can('zones') && !bookingStarted && (
            <>
              <Link to={`/organizer/events/${eventId}/zones/${z.id}/edit`} style={{ textDecoration: 'none' }}>
                <Button size="sm" variant="tertiary" aria-label={`Edit zone ${z.name}`}>
                  <Edit3 size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Edit</span>
                </Button>
              </Link>
              <Button
                size="sm"
                variant="destructive-outline"
                aria-label={`Delete zone ${z.name}`}
                onClick={() => {
                  setDeleteError('');
                  setDeletePassword('');
                  setDeleteTarget(z);
                }}
              >
                <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Delete</span>
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <section className="tw-card" aria-label="Event Zones">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
        <div>
          <h2 className="type-headline">Zones &amp; Ticket Categories</h2>
          <p className="type-caption" style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
            At least one zone with priced categories is required before publishing. {bookingStarted ? 'Locked after bookings open.' : ''}
          </p>
        </div>

        {can('zones') && !bookingStarted && (
          <Link to={`/organizer/events/${eventId}/zones/create`} style={{ textDecoration: 'none' }}>
            <Button variant="secondary">
              <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Add Zone</span>
            </Button>
          </Link>
        )}
      </div>

      {status === 'loading' ? (
        <LoadingSkeleton lines={4} />
      ) : status === 'error' ? (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Zones"
          message={errorMsg}
          isUnauthorized={isUnauthorized}
          onRetry={() => void loadZones()}
        />
      ) : (
        <DataTable
          viewId="organizer.eventZones"
          cardColumns={2}
          columns={columns}
          rows={filteredZones}
          rowKey={(z) => z.id}
          status={filteredZones.length === 0 ? 'empty' : 'ready'}
          errorMessage={errorMsg}
          onRetry={() => void loadZones()}
          onRefresh={() => void loadZones()}
          lastUpdated={lastUpdated}
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search zones..."
          emptyTitle="No zones configured yet"
          emptyDescription="Add a venue zone with ticket categories to prepare this event for publishing."
          renderCard={(z) => (
            <RecordCard
              title={z.name}
              subtitle={z.description || `${z.categories?.length ?? 0} categories`}
              badges={<StatusBadge {...resolveModuleStatus('ticket', z.status ?? 'active')} />}
              fields={[
                { label: 'Capacity', value: formatNumber(z.totalCapacity), tabular: true },
                { label: 'Sold / Avail', value: `${formatNumber(z.ticketsSold)} / ${formatNumber(z.availableTickets)}`, tabular: true },
                { label: 'On Hold', value: formatNumber(z.ticketsOnHold), tabular: true },
              ]}
              actions={
                can('zones') && !bookingStarted ? (
                  <div style={{ display: 'inline-flex', gap: 'var(--space-2)' }}>
                    <Link to={`/organizer/events/${eventId}/zones/${z.id}/edit`} style={{ textDecoration: 'none' }}>
                      <Button size="sm" variant="tertiary"><Edit3 size={14} /> Edit</Button>
                    </Link>
                    <Button size="sm" variant="destructive-outline" onClick={() => setDeleteTarget(z)}>
                      <Trash2 size={14} /> Delete
                    </Button>
                  </div>
                ) : undefined
              }
            />
          )}
        />
      )}

      <AlertDialog.Root
        open={Boolean(deleteTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setDeleteTarget(null);
            setDeletePassword('');
            setDeleteError('');
          }
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="overlay-backdrop" />
          <AlertDialog.Popup
            className="modal-panel surface-raised"
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 61,
              width: 'min(460px, calc(100vw - 32px))',
            }}
          >
            <MotionModalContent style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
              <AlertDialog.Title className="type-title">Confirm Zone Deletion</AlertDialog.Title>
              <AlertDialog.Close
                render={
                  <Button iconOnly variant="tertiary" aria-label="Close delete dialog" tooltip="Close">
                    <X size={16} strokeWidth={1.5} aria-hidden="true" />
                  </Button>
                }
              />
            </div>
            <AlertDialog.Description className="type-body">
              Enter your manager password to permanently remove zone <strong>{deleteTarget?.name}</strong> and its ticket categories.
            </AlertDialog.Description>
            <FormField id="zone-del-pw" label="Manager Password" error={deleteError || undefined} required>
              <TextField id="zone-del-pw" type="password" value={deletePassword} onChange={setDeletePassword} placeholder="Enter your password" />
            </FormField>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
              <Button variant="tertiary" onClick={() => { setDeleteTarget(null); setDeletePassword(''); setDeleteError(''); }}>
                Cancel
              </Button>
              <Button variant="destructive" disabled={deleting} onClick={() => void handleConfirmDeleteZone()}>
                {deleting ? 'Deleting...' : 'Delete Zone'}
              </Button>
            </div>
            </MotionModalContent>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </section>
  );
}
