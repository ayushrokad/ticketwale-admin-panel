import React, { useCallback, useEffect, useState } from 'react';
import { Building2, CheckCircle2, Info, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { FormField } from '../../../components/ui/FormField';
import { ImageUploadField } from '../../../components/ui/ImageUploadField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Checkbox, TextField } from '../../../components/ui/controls';
import {
  createOrganization,
  getOrganizerOrganization,
  uploadOrganizationLogo,
} from '../../../services/organizer/organizationApi';
import { normalizeOrganizerMediaUrl } from '../../../services/organizer/zoneApi';
import type { OrganizationProfile } from '../../../types/organizer';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';

export function OrganizationSetupPage({
  baseUrlOverride,
  fetchImpl,
  embedded = false,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
  embedded?: boolean;
}) {
  const { token, user } = useOrganizerAuth();
  const navigate = useNavigate();

  const [lookupStatus, setLookupStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [existingOrg, setExistingOrg] = useState<OrganizationProfile | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState(user?.name ?? '');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const loadOrg = useCallback(async () => {
    setLookupStatus('loading');
    setLookupError('');
    setIsUnauthorized(false);
    const res = await getOrganizerOrganization({ token, baseUrlOverride, fetchImpl });
    if (!res.ok && res.status !== 404) {
      setLookupStatus('error');
      setLookupError(res.message);
      setIsUnauthorized(Boolean(res.isUnauthorized));
      return;
    }
    const org = res.ok ? res.data?.data ?? res.data?.organization ?? null : null;
    setExistingOrg(org && org.name ? org : null);
    setLookupStatus('ready');
  }, [token, baseUrlOverride, fetchImpl]);

  useEffect(() => {
    void loadOrg();
  }, [loadOrg]);

  const { confirmLeaveOpen, requestLeave, confirmLeave, cancelLeave } = useUnsavedGuard(
    !existingOrg && isDirty && !submitting
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    if (!name.trim()) {
      setFormError('Organization name is required.');
      return;
    }
    if (!contactPerson.trim()) {
      setFormError('Contact person is required.');
      return;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      setFormError('Phone number must contain exactly 10 Indian mobile digits.');
      return;
    }
    if (!termsAccepted) {
      setFormError('You must accept the Organizer terms before creating an organization.');
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      let uploadedLogoUrl: string | undefined;
      if (logoFile) {
        const upRes = await uploadOrganizationLogo(logoFile, { token, baseUrlOverride, fetchImpl });
        if (!upRes.ok) {
          setFormError(`Logo upload failed: ${upRes.message}`);
          return;
        }
        uploadedLogoUrl = upRes.data?.url ?? upRes.data?.fileUrl ?? upRes.data?.data?.url;
      }

      const createRes = await createOrganization(
        {
          name: name.trim(),
          contactPerson: contactPerson.trim(),
          phone: phone.trim(),
          termsAccepted: true,
          notes: notes.trim() || undefined,
          logoUrl: uploadedLogoUrl,
        },
        { token, baseUrlOverride, fetchImpl }
      );

      if (!createRes.ok) {
        setFormError(createRes.message);
        return;
      }

      setIsDirty(false);
      navigate('/organizer/dashboard', { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="tab-content-stack">
      {!embedded && (
        <PageHeader
          breadcrumbs={[{ label: 'Ticketwale Operations', to: '/organizer/profile' }, { label: 'Organization Profile' }]}
          title={existingOrg ? existingOrg.name : 'Create Organization'}
          subtitle={
            existingOrg
              ? 'Verified organization profile and onboarding status.'
              : 'Complete your organization profile before creating and publishing events.'
          }
          onRefresh={() => void loadOrg()}
          refreshing={lookupStatus === 'loading'}
          primaryAction={
            existingOrg ? (
              <Link to="/organizer/events/create" style={{ textDecoration: 'none' }}>
                <Button variant="primary">
                  <Plus size={15} strokeWidth={1.5} aria-hidden="true" />
                  <span>Create Event</span>
                </Button>
              </Link>
            ) : undefined
          }
        />
      )}

      {lookupStatus === 'loading' && (
        <div className="tw-card"><LoadingSkeleton lines={4} /></div>
      )}

      {lookupStatus === 'error' && (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Organization Profile"
          message={lookupError}
          isUnauthorized={isUnauthorized}
          onRetry={() => void loadOrg()}
        />
      )}

      {lookupStatus === 'ready' && existingOrg && (
        <section className="tw-card" style={{ maxWidth: 740, display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            {existingOrg.logoUrl ? (
              <img
                src={normalizeOrganizerMediaUrl(existingOrg.logoUrl, baseUrlOverride)}
                alt={existingOrg.name}
                style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover', border: '1px solid var(--separator)' }}
              />
            ) : (
              <div style={{ width: 64, height: 64, borderRadius: 12, background: 'var(--bg-canvas)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--separator)' }}>
                <Building2 size={26} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              </div>
            )}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <CheckCircle2 size={15} style={{ color: 'var(--status-success-text)' }} aria-hidden="true" />
                <StatusBadge tone="success" label="Organization Active" />
              </div>
              <h2 className="type-title" style={{ marginTop: 4 }}>{existingOrg.name}</h2>
            </div>
          </div>

          <div className="kpi-grid-2">
            <div className="mini-stat"><span className="type-footnote">Contact Person</span><strong>{existingOrg.contactPerson}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Phone</span><strong className="mono">{existingOrg.phone}</strong></div>
          </div>

          {existingOrg.notes && (
            <div className="tw-recessed type-body">{existingOrg.notes}</div>
          )}

          <div className="tw-recessed type-footnote" style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start' }}>
            <Info size={14} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <span>
              Organization editing is currently locked after onboarding; an organization profile update endpoint (`PUT /organizer/update`) is not configured in the API contract.
            </span>
          </div>
        </section>
      )}

      {lookupStatus === 'ready' && !existingOrg && (
        <form onSubmit={handleSubmit} noValidate className="tw-card" style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {formError && (
            <div role="alert" className="auth-alert is-error">
              <span className="type-footnote">{formError}</span>
            </div>
          )}

          <ImageUploadField
            id="org-logo"
            label="Organization Logo (Square 1:1, JPG/PNG/WebP, max 8MB)"
            purpose="organizer_profile"
            stagedFile={logoFile}
            onFileChange={(file) => {
              setLogoFile(file);
              setIsDirty(true);
            }}
          />

          <FormField id="org-name" label="Organization Name" required>
            <TextField id="org-name" value={name} onChange={(v) => { setName(v); setIsDirty(true); }} placeholder="e.g. Spacebound Live" />
          </FormField>

          <FormField id="org-contact" label="Contact Person" required>
            <TextField id="org-contact" value={contactPerson} onChange={(v) => { setContactPerson(v); setIsDirty(true); }} placeholder="Full name" />
          </FormField>

          <FormField id="org-phone" label="Indian Mobile Number (10 digits)" required>
            <TextField id="org-phone" value={phone} onChange={(v) => { setPhone(v); setIsDirty(true); }} placeholder="9876543210" />
          </FormField>

          <FormField id="org-notes" label="Notes">
            <TextField id="org-notes" value={notes} onChange={(v) => { setNotes(v); setIsDirty(true); }} placeholder="Optional organization description" />
          </FormField>

          <Checkbox
            checked={termsAccepted}
            onChange={(v) => { setTermsAccepted(v); setIsDirty(true); }}
            label="I accept the Ticketwale Organizer Terms & Guidelines"
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
            <Button type="button" variant="secondary" onClick={() => requestLeave('/organizer/dashboard')}>
              <span>Cancel</span>
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              <span>{submitting ? 'Creating Organization...' : 'Create Organization'}</span>
            </Button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Discard organization setup?"
        description="Unsaved organization onboarding details will be discarded."
        confirmLabel="Discard"
        destructive
        auditNote=""
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </div>
  );
}
