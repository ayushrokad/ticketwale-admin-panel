import React, { useCallback, useEffect, useState } from 'react';
import { Camera, Flashlight, QrCode } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { UnavailableState } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SelectField, TextField } from '../../../components/ui/controls';
import { getStaffAssignments } from '../../../services/organizer/assignmentApi';
import type { StaffAssignmentRecord } from '../../../types/organizer';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';

export function ScannerPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { token, user } = useOrganizerAuth();
  const [ticketCode, setTicketCode] = useState('');
  const [torchOn, setTorchOn] = useState(false);
  const [cameraSupported, setCameraSupported] = useState<boolean | null>(null);
  const [cameraMsg, setCameraMsg] = useState('');
  const [manualResult, setManualResult] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<StaffAssignmentRecord[]>([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [assignmentsStatus, setAssignmentsStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [assignmentsError, setAssignmentsError] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const loadAssignments = useCallback(async () => {
    setAssignmentsStatus('loading');
    setAssignmentsError('');
    setIsUnauthorized(false);
    const res = await getStaffAssignments({ token, baseUrlOverride, fetchImpl });
    if (!res.ok) {
      setAssignmentsStatus('error');
      setAssignmentsError(res.message);
      setIsUnauthorized(Boolean(res.isUnauthorized));
      return;
    }
    const list = res.data?.data ?? res.data?.assignments ?? [];
    if (Array.isArray(list)) {
      const scoped =
        user?.role === 'gate_staff'
          ? list.filter((a) => a.staffName === user.name || a.role === 'gate_staff')
          : list;
      setAssignments(scoped);
      if (scoped.length > 0) setSelectedEventId(scoped[0].eventId);
    }
    setAssignmentsStatus('ready');
  }, [token, baseUrlOverride, fetchImpl, user?.name, user?.role]);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  async function requestCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraSupported(false);
      setCameraMsg('Camera API unavailable in this browser context. Enter a ticket reference manually below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      stream.getTracks().forEach((t) => t.stop());
      setCameraSupported(true);
      setCameraMsg('Camera permission verified. Live QR stream verification is waiting on the backend check-in endpoint.');
    } catch {
      setCameraSupported(false);
      setCameraMsg('Camera permission denied or no camera device detected.');
    }
  }

  function handleManualVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!ticketCode.trim()) {
      setManualResult('Enter a valid ticket number or QR code payload before verifying.');
      return;
    }
    setManualResult(
      `Ticket verification endpoint is pending backend confirmation — "${ticketCode.trim()}" was not marked checked in.`
    );
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Event Operations', to: '/organizer/scanner' }, { label: 'Gate Scanner' }]}
        title="Gate Scanner & Verification"
        subtitle="Scan attendee QR passes or validate manual references at assigned venue gates."
      />

      {assignmentsStatus === 'error' && (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Assigned Gate Events"
          message={assignmentsError}
          isUnauthorized={isUnauthorized}
          onRetry={() => void loadAssignments()}
        />
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-4)', alignItems: 'start' }}>
        <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="type-headline">QR Viewfinder</h2>
            <StatusBadge tone="warning" label="Check-In API Pending" />
          </div>

          {assignments.length > 0 && (
            <FormField id="scan-ev" label="Assigned Event Context">
              <SelectField
                ariaLabel="Assigned Event"
                value={selectedEventId}
                onChange={setSelectedEventId}
                searchable={false}
                options={assignments.map((a) => ({ value: a.eventId, label: a.eventName ?? a.eventId }))}
              />
            </FormField>
          )}

          <div
            style={{
              height: 190,
              borderRadius: 'var(--radius-md)',
              background: '#111827',
              color: '#e5e7eb',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              border: '2px dashed #4b5563',
            }}
          >
            <QrCode size={40} strokeWidth={1.5} aria-hidden="true" />
            <span className="type-caption" style={{ color: '#d1d5db' }}>
              {cameraSupported ? 'Camera Permission Ready (Awaiting QR Decode API)' : 'QR Camera Viewfinder'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <Button variant="primary" onClick={() => void requestCamera()}>
              <Camera size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Enable Camera</span>
            </Button>
            <Button variant="secondary" onClick={() => setTorchOn((prev) => !prev)}>
              <Flashlight size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>{torchOn ? 'Torch On' : 'Torch Off'}</span>
            </Button>
          </div>

          {cameraMsg && <p className="type-footnote" style={{ color: 'var(--text-secondary)', margin: 0 }}>{cameraMsg}</p>}
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <form onSubmit={handleManualVerify} className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h2 className="type-headline">Manual Ticket Verification</h2>
            <FormField id="manual-tkt" label="Ticket Number or QR Reference">
              <TextField id="manual-tkt" value={ticketCode} onChange={setTicketCode} placeholder="TW-9001" />
            </FormField>
            <div>
              <Button type="submit" variant="secondary">Verify Reference</Button>
            </div>
            {manualResult && (
              <div role="status" className="tw-recessed type-footnote">
                {manualResult}
              </div>
            )}
          </form>

          <UnavailableState
            title="Scan History Endpoint Pending"
            reason="Real-time venue scan log retrieval and authoritative check-in endpoints are not yet configured in the backend API."
            badgeTone="warning"
            badgeLabel="Backend Pending"
          />
        </div>
      </div>
    </div>
  );
}
