import React, { useCallback, useEffect, useState } from 'react';
import { Info, ShieldAlert, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { FormField } from '../../../components/ui/FormField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { TextField } from '../../../components/ui/controls';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import {
  changeMemberPassword,
  deleteSubordinateMember,
  getMemberById,
} from '../../../services/organizer/memberApi';
import type { OrganizerTeamMember } from '../../../types/organizer';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS, canManageMemberRole } from '../auth/organizerPermissions';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';

export function ManageTeamMemberPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { memberId = '' } = useParams();
  const { user, token } = useOrganizerAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [member, setMember] = useState<OrganizerTeamMember | null>(null);

  const [newSubPw, setNewSubPw] = useState('');
  const [confirmSubPw, setConfirmSubPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [managerDeletePw, setManagerDeletePw] = useState('');
  const [delError, setDelError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const returnPath = '/organizer/staff/workspace';

  const loadMember = useCallback(async () => {
    if (!memberId) {
      setStatus('error');
      setErrorMsg('Member identifier is missing.');
      return;
    }
    setStatus('loading');
    setErrorMsg('');
    setIsUnauthorized(false);
    const res = await getMemberById(memberId, { token, baseUrlOverride, fetchImpl });
    if (!res.ok) {
      setStatus('error');
      setErrorMsg(res.message);
      setIsUnauthorized(Boolean(res.isUnauthorized));
      return;
    }
    const found = res.data?.data ?? res.data?.user ?? null;
    if (!found) {
      setStatus('error');
      setErrorMsg('Team member record not found.');
      return;
    }
    setMember(found);
    setStatus('ready');
  }, [memberId, token, baseUrlOverride, fetchImpl]);

  useEffect(() => {
    void loadMember();
  }, [loadMember]);

  const canManage = Boolean(user && member && canManageMemberRole(user.role, member.role));

  async function handleChangeSubPw(e: React.FormEvent) {
    e.preventDefault();
    if (!member || !canManage || pwSaving) return;
    if (newSubPw.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9])/.test(newSubPw)) {
      setPwMsg({ tone: 'error', text: 'Password must be at least 8 characters with a letter, number, and symbol.' });
      return;
    }
    if (newSubPw !== confirmSubPw) {
      setPwMsg({ tone: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    setPwSaving(true);
    try {
      const res = await changeMemberPassword(
        member.id,
        { newPassword: newSubPw, password: newSubPw },
        { token, baseUrlOverride, fetchImpl }
      );
      if (!res.ok) {
        setPwMsg({ tone: 'error', text: res.message });
        return;
      }
      setNewSubPw('');
      setConfirmSubPw('');
      setPwMsg({ tone: 'success', text: 'Member password updated on server.' });
    } finally {
      setPwSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!member || !canManage || deleting) return;
    if (!managerDeletePw) {
      setDelError('Enter your password to confirm deleting this account.');
      return;
    }
    setDelError('');
    setDeleting(true);
    try {
      const res = await deleteSubordinateMember(member.id, managerDeletePw, {
        token,
        baseUrlOverride,
        fetchImpl,
      });
      if (!res.ok) {
        setDelError(res.message);
        return;
      }
      setConfirmDeleteOpen(false);
      navigate(returnPath, { replace: true });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[
          { label: 'Team & Setup', to: returnPath },
          { label: 'Team Directory', to: returnPath },
          { label: member?.name ?? 'Manage Member' },
        ]}
        title={member?.name ?? 'Manage Team Member'}
        subtitle="Inspect member permissions, update subordinate credentials, or remove account access."
        secondaryActions={
          <Button variant="secondary" onClick={() => navigate(returnPath)}>
            <span>Back to Directory</span>
          </Button>
        }
      />

      {status === 'loading' && (
        <div className="tw-card"><LoadingSkeleton lines={5} /></div>
      )}

      {status === 'error' && (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Member Account"
          message={errorMsg}
          isUnauthorized={isUnauthorized}
          onRetry={() => void loadMember()}
        />
      )}

      {status === 'ready' && member && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: 740 }}>
          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <div>
                <h2 className="type-headline">Account Profile</h2>
                <div className="type-caption" style={{ color: 'var(--text-secondary)' }}>{member.email}</div>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                <StatusBadge tone="info" label={ORGANIZER_ROLE_LABELS[member.role] ?? member.role} />
                <StatusBadge {...resolveModuleStatus('team', member.status)} />
              </div>
            </div>

            <div className="kpi-grid-2">
              <div className="mini-stat"><span className="type-footnote">Phone</span><strong className="mono">{member.phone || '—'}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Member ID</span><strong className="mono">{member.id}</strong></div>
            </div>

            <div className="tw-recessed type-footnote" style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start' }}>
              <Info size={14} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>
                Editing member profile attributes (name, phone number, role transfer, or active/suspended status) requires an authorized backend user-update endpoint (`PUT /auth/updateSub`) and is kept read-only until deployed.
              </span>
            </div>
          </section>

          {!canManage ? (
            <div role="alert" className="auth-alert is-error">
              <ShieldAlert size={16} strokeWidth={1.75} aria-hidden="true" />
              <span className="type-footnote">
                Your current role does not have hierarchical authority to modify credentials or remove a {ORGANIZER_ROLE_LABELS[member.role]} account.
              </span>
            </div>
          ) : (
            <>
              <form onSubmit={handleChangeSubPw} noValidate className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <h2 className="type-headline">Reset Subordinate Password</h2>
                {pwMsg && (
                  <div role={pwMsg.tone === 'error' ? 'alert' : 'status'} className={`auth-alert ${pwMsg.tone === 'error' ? 'is-error' : 'is-ready'}`}>
                    <span className="type-footnote">{pwMsg.text}</span>
                  </div>
                )}
                <FormField id="sub-pw-new" label="New Password" required>
                  <TextField id="sub-pw-new" type="password" value={newSubPw} onChange={setNewSubPw} placeholder="Min 8 chars, letter + number + symbol" />
                </FormField>
                <FormField id="sub-pw-conf" label="Confirm New Password" required>
                  <TextField id="sub-pw-conf" type="password" value={confirmSubPw} onChange={setConfirmSubPw} placeholder="Re-enter new password" />
                </FormField>
                <div>
                  <Button type="submit" variant="primary" disabled={pwSaving}>
                    <span>{pwSaving ? 'Updating...' : 'Update Password'}</span>
                  </Button>
                </div>
              </form>

              <section className="tw-card" style={{ borderColor: 'var(--status-danger-border)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <h2 className="type-headline" style={{ color: 'var(--danger)' }}>Remove Subordinate Account</h2>
                <p className="type-footnote" style={{ color: 'var(--text-secondary)', margin: 0 }}>
                  Permanently deletes this account and revokes access to assigned operations. Requires your manager password confirmation.
                </p>
                {delError && (
                  <div role="alert" className="auth-alert is-error">
                    <span className="type-footnote">{delError}</span>
                  </div>
                )}
                <FormField id="del-sub-pw" label="Confirm Your Password" required>
                  <TextField id="del-sub-pw" type="password" value={managerDeletePw} onChange={setManagerDeletePw} placeholder="Enter your password to authorize deletion" />
                </FormField>
                <div>
                  <Button
                    type="button"
                    variant="destructive-outline"
                    onClick={() => {
                      if (!managerDeletePw) {
                        setDelError('Enter your password before requesting account deletion.');
                        return;
                      }
                      setDelError('');
                      setConfirmDeleteOpen(true);
                    }}
                  >
                    <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Delete Member Account</span>
                  </Button>
                </div>
              </section>
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete Subordinate Account?"
        description={`Confirm permanent removal of ${member?.name ?? 'this team member'} (${member?.email ?? ''}).`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete Account'}
        destructive
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
