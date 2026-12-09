import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { FormField } from '../../../components/ui/FormField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ErrorState, LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { NumberField, SelectField, TextField } from '../../../components/ui/controls';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import {
  createComplimentaryAllocation,
  getComplimentaryAllocationOne,
  returnComplimentaryAllocation,
} from '../../../services/organizer/complimentaryApi';
import { getOrganizerEvents } from '../../../services/organizer/eventApi';
import { getSubordinateMembers } from '../../../services/organizer/memberApi';
import { getEventZones } from '../../../services/organizer/zoneApi';
import type {
  ComplimentaryAllocationRecord,
  EventZoneRecord,
  OrganizerEventRecord,
  OrganizerTeamMember,
} from '../../../types/organizer';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS } from '../auth/organizerPermissions';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';

export function CreateEditComplimentaryPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { allocationId } = useParams();
  const isEdit = Boolean(allocationId);
  const { user, token } = useOrganizerAuth();
  const navigate = useNavigate();

  const returnPath = '/organizer/tickets?tab=complimentary';
  const role = user?.role ?? 'sub_admin';
  const canCreate = role === 'organizer' || role === 'admin';

  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const [events, setEvents] = useState<OrganizerEventRecord[]>([]);
  const [zones, setZones] = useState<EventZoneRecord[]>([]);
  const [members, setMembers] = useState<OrganizerTeamMember[]>([]);
  const [allocation, setAllocation] = useState<ComplimentaryAllocationRecord | null>(null);

  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [selectedCategoryName, setSelectedCategoryName] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [quantity, setQuantity] = useState('5');
  const [notes, setNotes] = useState('');
  const [returnQty, setReturnQty] = useState('1');

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmReturnMode, setConfirmReturnMode] = useState<'return' | 'revert' | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const { confirmLeaveOpen, requestLeave, confirmLeave, cancelLeave } = useUnsavedGuard(
    isDirty && !submitting
  );

  useEffect(() => {
    if (!isEdit && !canCreate) {
      setStatus('ready');
      return;
    }

    let cancelled = false;
    setStatus('loading');
    void (async () => {
      if (isEdit && allocationId) {
        const res = await getComplimentaryAllocationOne(allocationId, { token, baseUrlOverride, fetchImpl });
        if (cancelled) return;
        if (!res.ok) {
          setIsUnauthorized(Boolean(res.isUnauthorized));
          const isMissingApi = res.status === 501 || res.status === 404 || res.isUnavailable;
          setErrorMsg(
            isMissingApi
              ? 'Complimentary ticket backend endpoint (GET /organizer/complimentary/:id) is not deployed in this API environment.'
              : res.message
          );
          setStatus(isMissingApi ? 'unavailable' : 'error');
          return;
        }
        const rec = res.data?.allocation ?? res.data?.data ?? null;
        if (!rec) {
          setStatus('error');
          setErrorMsg('Complimentary allocation record not found.');
          return;
        }
        setAllocation(rec);
        setReturnQty(String(Math.max(1, rec.quantity - rec.returnedQuantity)));
        setIsDirty(false);
        setStatus('ready');
        return;
      }

      const [evRes, memRes] = await Promise.all([
        getOrganizerEvents({ limit: 100 }, { token, baseUrlOverride, fetchImpl }),
        getSubordinateMembers({ token, baseUrlOverride, fetchImpl }),
      ]);
      if (cancelled) return;

      const failed = [!evRes.ok ? evRes : null, !memRes.ok ? memRes : null].find(Boolean);
      if (failed && !failed.ok) {
        setStatus('error');
        setErrorMsg(failed.message);
        setIsUnauthorized(Boolean(failed.isUnauthorized));
        return;
      }

      const evRows = evRes.ok ? evRes.data?.data ?? evRes.data?.events ?? [] : [];
      const memRows = memRes.ok ? memRes.data?.data ?? memRes.data?.users ?? [] : [];

      const validEvents = Array.isArray(evRows) ? evRows : [];
      const callerRole = user?.role ?? 'admin';
      const validRecipients = (Array.isArray(memRows) ? memRows : []).filter((m) =>
        callerRole === 'organizer'
          ? m.role === 'admin' || m.role === 'sub_admin' || m.role === 'gate_staff'
          : m.role === 'sub_admin' || m.role === 'gate_staff'
      );

      setEvents(validEvents);
      setMembers(validRecipients);
      const firstEvId = validEvents[0]?.id ?? '';
      setSelectedEventId(firstEvId);
      setSelectedMemberId(validRecipients[0]?.id ?? '');
      setIsDirty(false);
      setStatus('ready');
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, allocationId, canCreate, user?.role, token, baseUrlOverride, fetchImpl]);

  useEffect(() => {
    if (isEdit || !canCreate || !selectedEventId) {
      setZones([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      const res = await getEventZones(selectedEventId, { token, baseUrlOverride, fetchImpl });
      if (cancelled) return;
      const list = res.ok ? res.data?.data ?? res.data?.zones ?? [] : [];
      const validZones = Array.isArray(list) ? list : [];
      setZones(validZones);
      const firstZone = validZones[0];
      setSelectedZoneId(firstZone?.id ?? '');
      setSelectedCategoryName(firstZone?.categories?.[0]?.name ?? '');
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, canCreate, selectedEventId, token, baseUrlOverride, fetchImpl]);

  const activeEvent = useMemo(() => events.find((e) => e.id === selectedEventId), [events, selectedEventId]);
  const activeZone = useMemo(() => zones.find((z) => z.id === selectedZoneId), [zones, selectedZoneId]);
  const activeMember = useMemo(() => members.find((m) => m.id === selectedMemberId), [members, selectedMemberId]);

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const qty = Number(quantity);
    if (!activeEvent || !activeZone || !activeMember) {
      setFormError('Select an event, zone, and authorized recipient member.');
      return;
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      setFormError('Allocation quantity must be a positive whole number.');
      return;
    }
    if (qty > activeZone.availableTickets) {
      setFormError(`Cannot allocate ${qty} passes — only ${activeZone.availableTickets} available in ${activeZone.name}.`);
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const res = await createComplimentaryAllocation(
        {
          eventId: activeEvent.id,
          eventName: activeEvent.name,
          zoneId: activeZone.id,
          zoneName: activeZone.name,
          categoryName: selectedCategoryName || undefined,
          recipientEmail: activeMember.email,
          recipientName: activeMember.name,
          recipientRole: activeMember.role,
          quantity: qty,
          notes: notes.trim() || undefined,
        },
        { token, baseUrlOverride, fetchImpl }
      );
      if (!res.ok) {
        if (res.status === 404 || res.status === 501 || res.isUnavailable) {
          setStatus('unavailable');
          setErrorMsg(
            'Complimentary ticket persistence API (POST /organizer/complimentary/allocate) is not deployed on the backend server. Allocations cannot be synced across devices until enabled.'
          );
          return;
        }
        setFormError(res.message);
        return;
      }
      setIsDirty(false);
      navigate(returnPath, { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmReturnOrRevert() {
    if (!allocation || !confirmReturnMode || submitting) return;
    const remaining = Math.max(0, allocation.quantity - allocation.returnedQuantity);
    const qtyToReturn = confirmReturnMode === 'revert' ? remaining : Number(returnQty);

    if (!Number.isInteger(qtyToReturn) || qtyToReturn <= 0 || qtyToReturn > remaining) {
      setFormError(`Return quantity must be a whole number between 1 and ${remaining}.`);
      setConfirmReturnMode(null);
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const res = await returnComplimentaryAllocation(
        allocation.id,
        { quantity: qtyToReturn, mode: confirmReturnMode },
        { token, baseUrlOverride, fetchImpl }
      );
      setConfirmReturnMode(null);
      if (!res.ok) {
        setFormError(res.message);
        return;
      }
      setIsDirty(false);
      navigate(returnPath, { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  const remainingBalance = allocation
    ? Math.max(0, allocation.quantity - allocation.returnedQuantity)
    : 0;

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[
          { label: 'Tickets & Inventory', to: '/organizer/tickets' },
          { label: 'Complimentary Allocations', to: returnPath },
          { label: isEdit ? 'Manage Allocation Balance' : 'Assign Free Tickets' },
        ]}
        title={isEdit ? 'Manage Complimentary Allocation' : 'Assign Complimentary Allocation'}
        subtitle={
          isEdit
            ? 'Return unused complimentary tickets or revert active allocations to restore zone inventory.'
            : 'Allocate server-tracked complimentary passes to Admin, Sub Admin, or Gate Staff team members.'
        }
        secondaryActions={
          <Button variant="secondary" onClick={() => requestLeave(returnPath)}>
            <span>Back to Allocations</span>
          </Button>
        }
      />

      {status === 'loading' && (
        <div className="tw-card"><LoadingSkeleton lines={4} /></div>
      )}

      {(status === 'error' || status === 'unavailable') && (
        <OrganizerStatusAlert
          status={status}
          title="Unable to Load Complimentary Workflow"
          unavailableTitle="Complimentary Backend Sync Pending"
          message={errorMsg}
          isUnauthorized={isUnauthorized}
        />
      )}

      {status === 'ready' && !isEdit && !canCreate && (
        <section className="tw-card">
          <ErrorState
            title="Allocation Permission Required"
            message="Only Organizer and Admin accounts can assign complimentary tickets. You can return unused passes assigned to your account from Complimentary Allocations."
          />
          <div style={{ marginTop: 'var(--space-3)' }}>
            <Button variant="secondary" onClick={() => navigate(returnPath)}>
              <span>Back to Complimentary Allocations</span>
            </Button>
          </div>
        </section>
      )}

      {status === 'ready' && !isEdit && canCreate && (
        <form onSubmit={handleCreateSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: 720 }}>
          {formError && (
            <div role="alert" className="auth-alert is-error">
              <span className="type-footnote">{formError}</span>
            </div>
          )}

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h2 className="type-headline">1. Inventory Source</h2>
            <FormField id="comp-ev" label="Event" required>
              <SelectField
                ariaLabel="Event"
                value={selectedEventId}
                onChange={(v) => { setSelectedEventId(v); setIsDirty(true); }}
                options={events.map((e) => ({ value: e.id, label: e.name }))}
                placeholder="Select event..."
              />
            </FormField>

            <FormField
              id="comp-zn"
              label="Zone"
              required
              hint={activeZone ? `Available for allocation: ${activeZone.availableTickets} / ${activeZone.totalCapacity}` : 'Select an event with configured zones'}
            >
              <SelectField
                ariaLabel="Zone"
                value={selectedZoneId}
                onChange={(v) => {
                  setSelectedZoneId(v);
                  const nextZone = zones.find((z) => z.id === v);
                  setSelectedCategoryName(nextZone?.categories?.[0]?.name ?? '');
                  setIsDirty(true);
                }}
                options={zones.map((z) => ({ value: z.id, label: `${z.name} (${z.availableTickets} avail)` }))}
                placeholder="Select zone..."
              />
            </FormField>

            {activeZone && activeZone.categories && activeZone.categories.length > 0 && (
              <FormField
                id="comp-cat"
                label="Ticket Category"
                hint="Optional category tag for complimentary allocation reporting."
              >
                <SelectField
                  ariaLabel="Ticket Category"
                  value={selectedCategoryName}
                  onChange={(v) => {
                    setSelectedCategoryName(v);
                    setIsDirty(true);
                  }}
                  options={[
                    { value: '', label: 'All zone categories' },
                    ...activeZone.categories.map((c) => ({
                      value: c.name,
                      label: `${c.name} (${c.ticketType})`,
                    })),
                  ]}
                  placeholder="Select category..."
                />
              </FormField>
            )}
          </section>

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h2 className="type-headline">2. Recipient &amp; Quantity</h2>
            <FormField id="comp-rec" label="Authorized Team Recipient" required>
              <SelectField
                ariaLabel="Recipient"
                value={selectedMemberId}
                onChange={(v) => { setSelectedMemberId(v); setIsDirty(true); }}
                options={members.map((m) => ({
                  value: m.id,
                  label: `${m.name} (${m.email}) · ${ORGANIZER_ROLE_LABELS[m.role]}`,
                }))}
                placeholder="Select team member..."
              />
            </FormField>

            <FormField id="comp-qty" label="Pass Quantity" required>
              <NumberField
                id="comp-qty"
                min={1}
                max={activeZone?.availableTickets}
                value={quantity}
                onChange={(v) => { setQuantity(v); setIsDirty(true); }}
              />
            </FormField>

            <FormField
              id="comp-notes"
              label="Allocation Notes"
              hint="Optional context for audit and recipient reference."
            >
              <TextField
                id="comp-notes"
                value={notes}
                onChange={(v) => {
                  setNotes(v);
                  setIsDirty(true);
                }}
                placeholder="e.g., Sponsor passes or gate hospitality pool"
              />
            </FormField>
          </section>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
            <Button type="button" variant="secondary" onClick={() => requestLeave(returnPath)}>
              <span>Cancel</span>
            </Button>
            <Button type="submit" variant="primary" disabled={submitting || !activeEvent || !activeZone || !activeMember}>
              <span>{submitting ? 'Allocating...' : 'Assign Complimentary Passes'}</span>
            </Button>
          </div>
        </form>
      )}

      {status === 'ready' && isEdit && allocation && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: 680 }}>
          {formError && (
            <div role="alert" className="auth-alert is-error">
              <span className="type-footnote">{formError}</span>
            </div>
          )}

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
              <div>
                <h2 className="type-headline">{allocation.eventName} · {allocation.zoneName}</h2>
                <div className="type-caption" style={{ color: 'var(--text-secondary)' }}>
                  Recipient: {allocation.recipientName} ({allocation.recipientEmail})
                  {allocation.categoryName ? ` · Category: ${allocation.categoryName}` : ''}
                </div>
                {allocation.notes && (
                  <div className="type-footnote" style={{ color: 'var(--text-tertiary)', marginTop: 4 }}>
                    Notes: {allocation.notes}
                  </div>
                )}
              </div>
              <StatusBadge {...resolveModuleStatus('ticket', allocation.status)} />
            </div>

            <div className="kpi-grid-3">
              <div className="mini-stat"><span className="type-footnote">Issued</span><strong className="tabular">{allocation.quantity}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Returned</span><strong className="tabular">{allocation.returnedQuantity}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Remaining Balance</span><strong className="tabular">{remainingBalance}</strong></div>
            </div>
          </section>

          {remainingBalance > 0 && (
            <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <h2 className="type-headline">Return or Revert Balance</h2>
              <FormField id="ret-qty" label="Quantity to Return" required hint={`Up to ${remainingBalance} remaining tickets can be released back to zone inventory.`}>
                <NumberField
                  id="ret-qty"
                  min={1}
                  max={remainingBalance}
                  value={returnQty}
                  onChange={(v) => { setReturnQty(v); setIsDirty(true); }}
                />
              </FormField>

              <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                <Button type="button" variant="primary" disabled={submitting} onClick={() => setConfirmReturnMode('return')}>
                  <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Return Specified Quantity</span>
                </Button>
                {user?.role === 'organizer' && (
                  <Button type="button" variant="destructive-outline" disabled={submitting} onClick={() => setConfirmReturnMode('revert')}>
                    <span>Revert Entire Remaining Balance ({remainingBalance})</span>
                  </Button>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmReturnMode)}
        title={confirmReturnMode === 'revert' ? 'Revert Full Complimentary Balance?' : 'Confirm Complimentary Return?'}
        description={
          confirmReturnMode === 'revert'
            ? `Release all ${remainingBalance} remaining passes back to ${allocation?.zoneName ?? 'zone'} inventory?`
            : `Return ${returnQty} complimentary pass(es) from ${allocation?.recipientEmail ?? 'recipient'} back to zone inventory?`
        }
        confirmLabel={confirmReturnMode === 'revert' ? 'Revert Allocation' : 'Return Passes'}
        destructive={confirmReturnMode === 'revert'}
        onConfirm={() => void handleConfirmReturnOrRevert()}
        onCancel={() => setConfirmReturnMode(null)}
      />

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Discard unsaved complimentary changes?"
        description="Unsaved form changes will be lost if you navigate away."
        confirmLabel="Discard"
        destructive
        auditNote=""
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </div>
  );
}
