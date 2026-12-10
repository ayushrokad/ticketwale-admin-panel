import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { FormField } from '../../../components/ui/FormField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { SelectField } from '../../../components/ui/controls';
import {
  assignStaffToEvent,
  deleteStaffAssignment,
  getStaffAssignments,
} from '../../../services/organizer/assignmentApi';
import { getOrganizerEvents } from '../../../services/organizer/eventApi';
import { getSubordinateMembers } from '../../../services/organizer/memberApi';
import type {
  OrganizerEventRecord,
  OrganizerTeamMember,
  StaffAssignmentRecord,
} from '../../../types/organizer';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';

export function CreateEditAssignmentPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { assignmentId } = useParams();
  const isEdit = Boolean(assignmentId);
  const [searchParams] = useSearchParams();
  const preselectedEventId = searchParams.get('eventId') ?? '';
  const returnToParam = searchParams.get('returnTo');

  const { token, can } = useOrganizerAuth();
  const canReadEvents = can('events');
  const navigate = useNavigate();

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const [events, setEvents] = useState<Array<{ id: string; name: string }>>([]);
  const [staffList, setStaffList] = useState<OrganizerTeamMember[]>([]);
  const [assignments, setAssignments] = useState<StaffAssignmentRecord[]>([]);
  const [existingAssignment, setExistingAssignment] = useState<StaffAssignmentRecord | null>(null);

  const [selectedEventId, setSelectedEventId] = useState(preselectedEventId);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const returnPath = returnToParam || (selectedEventId ? `/organizer/assignments?eventId=${selectedEventId}` : '/organizer/assignments');
  const { confirmLeaveOpen, requestLeave, confirmLeave, cancelLeave } = useUnsavedGuard(
    isDirty && !submitting
  );

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setErrorMsg('');
    setIsUnauthorized(false);
    void (async () => {
      const [evRes, memRes, asgRes] = await Promise.all([
        canReadEvents
          ? getOrganizerEvents({ limit: 100 }, { token, baseUrlOverride, fetchImpl })
          : Promise.resolve(null),
        getSubordinateMembers({ token, baseUrlOverride, fetchImpl }),
        getStaffAssignments({ token, baseUrlOverride, fetchImpl }),
      ]);
      if (cancelled) return;

      const failed = [
        evRes && !evRes.ok ? evRes : null,
        !memRes.ok ? memRes : null,
        !asgRes.ok ? asgRes : null,
      ].find(Boolean);
      if (failed && !failed.ok) {
        setStatus('error');
        setErrorMsg(failed.message);
        setIsUnauthorized(Boolean(failed.isUnauthorized));
        return;
      }

      const evRows = evRes && evRes.ok ? evRes.data?.data ?? evRes.data?.events ?? [] : [];
      const memRows = memRes.ok ? memRes.data?.data ?? memRes.data?.users ?? [] : [];
      const asgRows = asgRes.ok ? asgRes.data?.data ?? asgRes.data?.assignments ?? [] : [];

      const validAsg = Array.isArray(asgRows) ? asgRows : [];
      let validEvents: Array<{ id: string; name: string }> = Array.isArray(evRows)
        ? evRows.map((e: OrganizerEventRecord) => ({ id: e.id, name: e.name }))
        : [];
      if (!canReadEvents && validEvents.length === 0) {
        const derived = new Map<string, string>();
        for (const a of validAsg) {
          if (a.eventId && !derived.has(a.eventId)) {
            derived.set(a.eventId, a.eventName ?? a.eventId);
          }
        }
        if (preselectedEventId && !derived.has(preselectedEventId)) {
          derived.set(preselectedEventId, preselectedEventId);
        }
        validEvents = Array.from(derived.entries()).map(([id, name]) => ({ id, name }));
      }
      const validGateStaff = Array.isArray(memRows) ? memRows.filter((m) => m.role === 'gate_staff') : [];

      setEvents(validEvents);
      setStaffList(validGateStaff);
      setAssignments(validAsg);

      if (isEdit && assignmentId) {
        const match = validAsg.find((a) => a.assignmentId === assignmentId) ?? null;
        if (!match) {
          setStatus('error');
          setErrorMsg('Target staff assignment record was not found.');
          return;
        }
        setExistingAssignment(match);
        setSelectedEventId(match.eventId);
        setSelectedStaffId(match.staffId);
      } else {
        setSelectedEventId((prev) => prev || preselectedEventId || validEvents[0]?.id || '');
      }

      setIsDirty(false);
      setStatus('ready');
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, assignmentId, preselectedEventId, token, canReadEvents, baseUrlOverride, fetchImpl]);

  const isDuplicatePair = useMemo(
    () =>
      assignments.some(
        (a) =>
          a.eventId === selectedEventId &&
          a.staffId === selectedStaffId &&
          (!isEdit || a.assignmentId !== assignmentId)
      ),
    [assignments, selectedEventId, selectedStaffId, isEdit, assignmentId]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    if (!selectedEventId) {
      setFormError('Select a target event.');
      return;
    }
    if (!selectedStaffId) {
      setFormError('Select an eligible Gate Staff member.');
      return;
    }
    if (isEdit && existingAssignment && existingAssignment.eventId === selectedEventId && existingAssignment.staffId === selectedStaffId) {
      setFormError('Select a different event or staff member to update this assignment.');
      return;
    }
    if (isDuplicatePair) {
      setFormError('This Gate Staff member is already assigned to the selected event.');
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const createRes = await assignStaffToEvent(selectedStaffId, selectedEventId, {
        token,
        baseUrlOverride,
        fetchImpl,
      });
      if (!createRes.ok) {
        setFormError(createRes.message);
        return;
      }

      if (isEdit && existingAssignment) {
        const delRes = await deleteStaffAssignment(existingAssignment.assignmentId, {
          token,
          baseUrlOverride,
          fetchImpl,
        });
        if (!delRes.ok) {
          setFormError(`Updated assignment created, but removing previous assignment failed: ${delRes.message}`);
          return;
        }
      }

      setIsDirty(false);
      navigate(`/organizer/assignments?eventId=${selectedEventId}`, { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[
          { label: 'Team & Setup', to: '/organizer/assignments' },
          { label: 'Staff Assignments', to: returnPath },
          { label: isEdit ? 'Reassign Staff' : 'Assign Gate Staff' },
        ]}
        title={isEdit ? 'Edit Staff Assignment' : 'Assign Gate Staff to Event'}
        subtitle="Bind a verified Gate Staff account to an event venue gate for scanner check-ins."
        secondaryActions={
          <Button variant="secondary" onClick={() => requestLeave(returnPath)}>
            <span>Back to Roster</span>
          </Button>
        }
      />

      {status === 'loading' && (
        <div className="tw-card"><LoadingSkeleton lines={4} /></div>
      )}

      {status === 'error' && (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Roster Data"
          message={errorMsg}
          isUnauthorized={isUnauthorized}
        />
      )}

      {status === 'ready' && (
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: 680 }}>
          {formError && (
            <div role="alert" className="auth-alert is-error">
              <span className="type-footnote">{formError}</span>
            </div>
          )}

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h2 className="type-headline">Assignment Target</h2>
            <FormField id="asg-event" label="Event" required>
              <SelectField
                ariaLabel="Target Event"
                value={selectedEventId}
                onChange={(v) => { setSelectedEventId(v); setIsDirty(true); }}
                options={events.map((e) => ({ value: e.id, label: e.name }))}
                placeholder="Choose event..."
              />
            </FormField>

            <FormField
              id="asg-staff"
              label="Eligible Gate Staff"
              required
              hint={
                staffList.length === 0
                  ? 'No Gate Staff accounts found. Create one in Team Directory first.'
                  : `${assignments.filter((a) => a.eventId === selectedEventId).length} staff currently assigned to selected event.`
              }
            >
              <SelectField
                ariaLabel="Gate Staff Member"
                value={selectedStaffId}
                onChange={(v) => { setSelectedStaffId(v); setIsDirty(true); }}
                options={staffList.map((s) => {
                  const already = assignments.some((a) => a.eventId === selectedEventId && a.staffId === s.id);
                  return {
                    value: s.id,
                    label: already ? `${s.name} (${s.email}) — Already Assigned` : `${s.name} (${s.email})`,
                  };
                })}
                placeholder="Choose Gate Staff member..."
              />
            </FormField>
          </section>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
            <Button type="button" variant="secondary" onClick={() => requestLeave(returnPath)}>
              <span>Cancel</span>
            </Button>
            <Button type="submit" variant="primary" disabled={submitting || events.length === 0 || staffList.length === 0}>
              <span>{submitting ? 'Saving...' : isEdit ? 'Save Reassignment' : 'Assign Gate Staff'}</span>
            </Button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Discard assignment changes?"
        description="Unsaved staff assignment selections will be discarded."
        confirmLabel="Discard"
        destructive
        auditNote=""
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </div>
  );
}
