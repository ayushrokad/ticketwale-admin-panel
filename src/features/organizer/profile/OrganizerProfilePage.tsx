import React, { useMemo, useState } from 'react';
import { Info, KeyRound, LogOut } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { FormField } from '../../../components/ui/FormField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SubNavTabs } from '../../../components/ui/SubNavTabs';
import { TextField } from '../../../components/ui/controls';
import { organizerRequest } from '../../../services/organizer/organizerApiClient';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS } from '../auth/organizerPermissions';
import { OrganizerNotificationsPage } from '../notifications/OrganizerNotificationsPage';
import { OrganizationSetupPage } from '../organization/OrganizationSetupPage';

export function OrganizerProfilePage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { user, token, can, logout } = useOrganizerAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const availableTabs = useMemo(() => {
    const list: Array<{ id: 'account' | 'organization' | 'notifications'; label: string }> = [
      { id: 'account', label: 'Account & Security' },
    ];
    if (can('organization_setup')) {
      list.push({ id: 'organization', label: 'Organization Profile' });
    }
    if (can('notifications')) {
      list.push({ id: 'notifications', label: 'Notifications' });
    }
    return list;
  }, [can]);

  const requestedTab = searchParams.get('tab') as 'account' | 'organization' | 'notifications' | null;
  const activeTab =
    requestedTab && availableTabs.some((t) => t.id === requestedTab) ? requestedTab : 'account';

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (saving || user?.role !== 'organizer') return;
    if (!currentPassword || !newPassword) {
      setPwMsg({ tone: 'error', text: 'Current and new passwords are required.' });
      return;
    }
    if (newPassword.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9])/.test(newPassword)) {
      setPwMsg({ tone: 'error', text: 'New password must be at least 8 characters with letter, number, and symbol.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ tone: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setSaving(true);
    try {
      const res = await organizerRequest<{ ok?: boolean }>(
        '/auth/changePassword',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        },
        { token, baseUrlOverride, fetchImpl }
      );
      if (!res.ok) {
        setPwMsg({ tone: 'error', text: res.message });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMsg({ tone: 'success', text: 'Password updated successfully.' });
    } finally {
      setSaving(false);
    }
  }

  const roleLabel = user ? ORGANIZER_ROLE_LABELS[user.role] : 'Member';

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Ticketwale Operations', to: '/organizer/dashboard' }, { label: 'Settings' }]}
        title="Settings"
        subtitle="Manage account security, organization profile, and workspace notifications."
      />

      {availableTabs.length > 1 && (
        <SubNavTabs
          tabs={availableTabs}
          activeTab={activeTab}
          onChange={(tab) => setSearchParams({ tab }, { replace: true })}
          ariaLabel="Settings sections"
        />
      )}

      {activeTab === 'organization' ? (
        <OrganizationSetupPage embedded baseUrlOverride={baseUrlOverride} fetchImpl={fetchImpl} />
      ) : activeTab === 'notifications' ? (
        <OrganizerNotificationsPage embedded />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: 680 }}>
        <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
            <div>
              <h2 className="type-headline">{user?.name ?? roleLabel}</h2>
              <div className="type-caption" style={{ color: 'var(--text-secondary)' }}>{user?.email}</div>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <StatusBadge tone="info" label={roleLabel} />
              <StatusBadge tone="success" label="Active Session" />
            </div>
          </div>

          <div className="kpi-grid-2">
            <div className="mini-stat"><span className="type-footnote">Organization</span><strong>{user?.organizationName ?? 'Ticketwale Workspace'}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Role Access</span><strong>{roleLabel}</strong></div>
          </div>

          <div className="tw-recessed type-footnote" style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'flex-start' }}>
            <Info size={14} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <span>
              Profile editing and account deletion request endpoints are not yet exposed in the Organizer API contract and remain pending backend deployment.
            </span>
          </div>
        </section>

        {user?.role === 'organizer' ? (
          <form onSubmit={handleChangePassword} noValidate className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <KeyRound size={16} strokeWidth={1.5} aria-hidden="true" />
              <h2 className="type-headline">Change Organizer Password</h2>
            </div>

            {pwMsg && (
              <div role={pwMsg.tone === 'error' ? 'alert' : 'status'} className={`auth-alert ${pwMsg.tone === 'error' ? 'is-error' : 'is-ready'}`}>
                <span className="type-footnote">{pwMsg.text}</span>
              </div>
            )}

            <FormField id="prof-cur" label="Current Password" required>
              <TextField id="prof-cur" type="password" value={currentPassword} onChange={setCurrentPassword} />
            </FormField>
            <FormField id="prof-new" label="New Password" required>
              <TextField id="prof-new" type="password" value={newPassword} onChange={setNewPassword} />
            </FormField>
            <FormField id="prof-conf" label="Confirm New Password" required>
              <TextField id="prof-conf" type="password" value={confirmPassword} onChange={setConfirmPassword} />
            </FormField>

            <div>
              <Button type="submit" variant="primary" disabled={saving}>
                <span>{saving ? 'Updating...' : 'Update Password'}</span>
              </Button>
            </div>
          </form>
        ) : (
          <section className="tw-card">
            <h2 className="type-headline">Password Management</h2>
            <p className="type-footnote" style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Self-service password change is restricted to Organizer owner accounts. {roleLabel} credential resets must be performed by an authorized upline manager in Team Directory (`POST /auth/changePassword/:id`).
            </p>
          </section>
        )}

        <div>
          <Button variant="secondary" onClick={() => setConfirmLogoutOpen(true)}>
            <LogOut size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Sign Out</span>
          </Button>
        </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmLogoutOpen}
        title="Sign out of Ticketwale?"
        description="Your active session token will be cleared from this browser."
        confirmLabel="Sign Out"
        auditNote=""
        onConfirm={() => {
          setConfirmLogoutOpen(false);
          logout();
          navigate('/login', { replace: true });
        }}
        onCancel={() => setConfirmLogoutOpen(false)}
      />
    </div>
  );
}
