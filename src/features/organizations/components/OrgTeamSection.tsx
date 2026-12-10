import { Eye, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { DetailDrawer } from '@/components/ui/DetailDrawer';
import { RecordCard } from '@/components/ui/RecordCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { AsyncResourceState } from '@/hooks/useAsyncResource';
import { formatNumber } from '@/utils/formatters';
import { resolveStatusTone } from '@/utils/statusTone';
import type { OrgTeamMemberRow } from '../types/organization.types';

function roleTone(role: string) {
  return role === 'Admin' ? 'info' : role === 'Sub Admin' ? 'warning' : 'neutral';
}

export function OrgTeamSection({
  organizationName,
  orgTeamRes,
  selectedTeamMember,
  onSelectTeamMember,
}: {
  organizationName: string;
  orgTeamRes: AsyncResourceState<{ items: OrgTeamMemberRow[] }>;
  selectedTeamMember: OrgTeamMemberRow | null;
  onSelectTeamMember: (member: OrgTeamMemberRow | null) => void;
}) {
  const teamMembers = orgTeamRes.data?.items ?? [];
  const roleCounts = {
    Admin: teamMembers.filter((m) => m.role === 'Admin').length,
    'Sub Admin': teamMembers.filter((m) => m.role === 'Sub Admin').length,
    'Gate Staff': teamMembers.filter((m) => m.role === 'Gate Staff').length,
  };

  return (
    <>
      <div className="tab-content-stack">
        <section className="tw-card" aria-label="Member Roles">
          <div className="kpi-card-top">
            <div>
              <h2 className="type-headline">Member Roles</h2>
              <p className="type-footnote" style={{ marginTop: 2 }}>
                Organization-level access for {organizationName}. Strictly separate from internal Ticketwale platform Super Admin permissions.
              </p>
            </div>
            <span
              className="type-footnote"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}
            >
              <ShieldCheck size={14} strokeWidth={1.5} aria-hidden="true" />
              Org-scoped roles only
            </span>
          </div>

          <div className="org-role-summary-grid">
            <div className="mini-stat">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                <StatusBadge tone="info" label="Admin" />
                <strong className="type-title tabular">{formatNumber(roleCounts.Admin)}</strong>
              </div>
              <span className="type-footnote">
                Primary organization account owner; manages organization events, inventory, and team members.
              </span>
            </div>
            <div className="mini-stat">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                <StatusBadge tone="warning" label="Sub Admin" />
                <strong className="type-title tabular">{formatNumber(roleCounts['Sub Admin'])}</strong>
              </div>
              <span className="type-footnote">
                Delegated operations coordinator for assigned events, ticket categories, and booking oversight.
              </span>
            </div>
            <div className="mini-stat">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                <StatusBadge tone="neutral" label="Gate Staff" />
                <strong className="type-title tabular">{formatNumber(roleCounts['Gate Staff'])}</strong>
              </div>
              <span className="type-footnote">
                Event entry validation operator assigned to specific events and venue gates.
              </span>
            </div>
          </div>
        </section>

        <section className="tw-card">
          <h2 className="type-headline">Organization Team Members</h2>
          <DataTable
            viewId="organizations.detail.team"
            cardColumns={2}
            columns={[
              {
                key: 'name',
                header: 'Member',
                sortValue: (r) => r.name,
                render: (r) => (
                  <div>
                    <strong>{r.name}</strong>
                    <div className="type-footnote mono">{r.memberId}</div>
                  </div>
                ),
              },
              {
                key: 'role',
                header: 'Organization Role',
                sortValue: (r) => r.role,
                render: (r) => <StatusBadge tone={roleTone(r.role)} label={r.role} />,
              },
              {
                key: 'contact',
                header: 'Email / Contact',
                render: (r) => (
                  <div>
                    <div>{r.email}</div>
                    <div className="type-footnote tabular">{r.phoneMasked}</div>
                  </div>
                ),
              },
              {
                key: 'scope',
                header: 'Assigned Events / Scope',
                render: (r) => r.scope ?? `${formatNumber(r.assignedEvents)} assigned event(s)`,
              },
              {
                key: 'inv',
                header: 'Invitation',
                render: (r) => {
                  const inviteLabel = r.invitationStatus ?? (r.status === 'Pending Invitation' ? 'Pending' : 'Accepted');
                  return <StatusBadge tone={resolveStatusTone(inviteLabel, 'team')} label={inviteLabel} />;
                },
              },
              {
                key: 'st',
                header: 'Account Status',
                render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'team')} label={r.status} />,
              },
              { key: 'dt', header: 'Date Added', sortValue: (r) => r.createdDate, render: (r) => r.createdDate },
              {
                key: 'act',
                header: 'Actions',
                render: (r) => (
                  <Button
                    size="sm"
                    variant="tertiary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectTeamMember(r);
                    }}
                  >
                    <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Inspect</span>
                  </Button>
                ),
              },
            ]}
            rows={teamMembers}
            rowKey={(r) => r.memberId}
            status={orgTeamRes.status}
            unavailableReason={orgTeamRes.unavailableReason}
            errorMessage={orgTeamRes.errorMessage}
            onRetry={() => void orgTeamRes.reload()}
            onRowClick={onSelectTeamMember}
            renderCard={(r) => {
              const inviteLabel =
                r.invitationStatus ?? (r.status === 'Pending Invitation' ? 'Pending' : 'Accepted');
              return (
                <RecordCard
                  title={r.name}
                  subtitle={r.memberId}
                  badges={
                    <>
                      <StatusBadge tone={roleTone(r.role)} label={r.role} />
                      <StatusBadge tone={resolveStatusTone(r.status, 'team')} label={r.status} />
                    </>
                  }
                  fields={[
                    { label: 'Email', value: r.email },
                    { label: 'Contact', value: r.phoneMasked, tabular: true },
                    { label: 'Assigned Scope', value: r.scope ?? `${formatNumber(r.assignedEvents)} event(s)`, fullWidth: true },
                    { label: 'Invitation Status', value: <StatusBadge tone={resolveStatusTone(inviteLabel, 'team')} label={inviteLabel} /> },
                    { label: 'Date Added', value: r.createdDate, tabular: true },
                  ]}
                  footerMeta={`${formatNumber(r.assignedEvents)} assigned event(s)`}
                  onClick={() => onSelectTeamMember(r)}
                  actions={
                    <Button size="sm" variant="tertiary" onClick={() => onSelectTeamMember(r)}>
                      <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>Inspect</span>
                    </Button>
                  }
                />
              );
            }}
          />
        </section>
      </div>

      <DetailDrawer
        open={Boolean(selectedTeamMember)}
        title={selectedTeamMember?.name ?? 'Team Member'}
        subtitle={selectedTeamMember ? `${organizationName} · Organization Member` : undefined}
        onClose={() => onSelectTeamMember(null)}
      >
        {selectedTeamMember && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="mini-stat"><span className="type-footnote">Member Reference</span><strong className="mono">{selectedTeamMember.memberId}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Organization Role</span><StatusBadge tone={roleTone(selectedTeamMember.role)} label={selectedTeamMember.role} /></div>
            <div className="mini-stat"><span className="type-footnote">Email</span><strong>{selectedTeamMember.email}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Masked Contact</span><strong className="tabular">{selectedTeamMember.phoneMasked}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Assigned Events / Scope</span><strong>{selectedTeamMember.scope ?? `${formatNumber(selectedTeamMember.assignedEvents)} event(s)`}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Invitation Status</span><strong>{selectedTeamMember.invitationStatus ?? (selectedTeamMember.status === 'Pending Invitation' ? 'Pending' : 'Accepted')}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Account Status</span><StatusBadge tone={resolveStatusTone(selectedTeamMember.status, 'team')} label={selectedTeamMember.status} /></div>
            <div className="mini-stat"><span className="type-footnote">Date Added</span><strong className="tabular">{selectedTeamMember.createdDate}</strong></div>
            <div className="tw-recessed type-footnote">
              Organization-level member permissions are scoped exclusively to {organizationName} and never grant internal Ticketwale Super Admin access.
            </div>
          </div>
        )}
      </DetailDrawer>
    </>
  );
}
