import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { FormField } from '../../../components/ui/FormField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { SelectField, TextField } from '../../../components/ui/controls';
import { createSubordinateMember } from '../../../services/organizer/memberApi';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';

export function CreateTeamMemberPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { user, token } = useOrganizerAuth();
  const navigate = useNavigate();
  const actorRole = user?.role ?? 'gate_staff';

  const creatableRoles: Array<{ value: 'admin' | 'sub_admin' | 'gate_staff'; label: string }> =
    actorRole === 'organizer'
      ? [
          { value: 'admin', label: 'Admin' },
          { value: 'sub_admin', label: 'Sub Admin' },
          { value: 'gate_staff', label: 'Gate Staff' },
        ]
      : actorRole === 'admin'
        ? [
            { value: 'sub_admin', label: 'Sub Admin' },
            { value: 'gate_staff', label: 'Gate Staff' },
          ]
        : [{ value: 'gate_staff', label: 'Gate Staff' }];

  const [role, setRole] = useState<'admin' | 'sub_admin' | 'gate_staff'>(creatableRoles[0].value);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const returnPath = '/organizer/staff/workspace';
  const { confirmLeaveOpen, requestLeave, confirmLeave, cancelLeave } = useUnsavedGuard(
    isDirty && !submitting
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    if (!fullName.trim()) {
      setFormError('Full name is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Valid email address is required.');
      return;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      setFormError('Phone must contain exactly 10 Indian digits.');
      return;
    }
    if (password.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9])/.test(password)) {
      setFormError('Password must be at least 8 characters and include a letter, number, and symbol.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Password and confirmation do not match.');
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const res = await createSubordinateMember(
        { name: fullName.trim(), email: email.trim(), phone: phone.trim(), password, role },
        { token, baseUrlOverride, fetchImpl }
      );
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

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[
          { label: 'Team & Setup', to: returnPath },
          { label: 'Team Directory', to: returnPath },
          { label: 'Add Member' },
        ]}
        title="Add Team Member"
        subtitle="Create a subordinate Admin, Sub Admin, or Gate Staff account within your role authority."
        secondaryActions={
          <Button variant="secondary" onClick={() => requestLeave(returnPath)}>
            <span>Back to Directory</span>
          </Button>
        }
      />

      <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: 680 }}>
        {formError && (
          <div role="alert" className="auth-alert is-error">
            <span className="type-footnote">{formError}</span>
          </div>
        )}

        <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <h2 className="type-headline">1. Role &amp; Identity</h2>
          <FormField id="mem-role" label="Assigned Role" required>
            <SelectField
              ariaLabel="Member Role"
              value={role}
              onChange={(v) => { setRole(v as 'admin' | 'sub_admin' | 'gate_staff'); setIsDirty(true); }}
              searchable={false}
              options={creatableRoles}
            />
          </FormField>
          <FormField id="mem-name" label="Full Name" required>
            <TextField id="mem-name" value={fullName} onChange={(v) => { setFullName(v); setIsDirty(true); }} placeholder="Full name" />
          </FormField>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-3)' }}>
            <FormField id="mem-email" label="Work Email" required>
              <TextField id="mem-email" type="email" value={email} onChange={(v) => { setEmail(v); setIsDirty(true); }} placeholder="member@ticketwale.com" />
            </FormField>
            <FormField id="mem-phone" label="Indian Mobile (10 digits)" required>
              <TextField id="mem-phone" value={phone} onChange={(v) => { setPhone(v); setIsDirty(true); }} placeholder="9876543210" />
            </FormField>
          </div>
        </section>

        <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <h2 className="type-headline">2. Account Credentials</h2>
          <FormField id="mem-pw" label="Password" required hint="Minimum 8 characters with letters, numbers, and a symbol.">
            <TextField
              id="mem-pw"
              type={showPw ? 'text' : 'password'}
              value={password}
              onChange={(v) => { setPassword(v); setIsDirty(true); }}
              placeholder="Enter password"
              suffix={
                <button
                  type="button"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPw((p) => !p)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'inline-flex', color: 'var(--text-secondary)' }}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              }
            />
          </FormField>
          <FormField id="mem-pw2" label="Confirm Password" required>
            <TextField
              id="mem-pw2"
              type={showPw ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(v) => { setConfirmPassword(v); setIsDirty(true); }}
              placeholder="Re-enter password"
            />
          </FormField>
        </section>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
          <Button type="button" variant="secondary" onClick={() => requestLeave(returnPath)}>
            <span>Cancel</span>
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            <span>{submitting ? 'Creating Account...' : 'Create Member Account'}</span>
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Discard new member details?"
        description="Unsaved account fields will be discarded if you leave now."
        confirmLabel="Discard"
        destructive
        auditNote=""
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </div>
  );
}
