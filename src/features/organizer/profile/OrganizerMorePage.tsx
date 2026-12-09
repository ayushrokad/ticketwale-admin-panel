import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/ui/PageHeader';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';

export function OrganizerMorePage() {
  const { can } = useOrganizerAuth();
  const links = [
    { to: '/organizer/staff/workspace', label: 'Team Directory', desc: 'Subordinate accounts & credentials', show: can('team') },
    { to: '/organizer/assignments', label: 'Staff Assignments', desc: 'Assign Gate Staff to events', show: can('assignments') },
    { to: '/organizer/organizations/create', label: 'Organization Profile', desc: 'Onboarding status & details', show: can('organization_setup') },
    {
      to: can('tickets') ? '/organizer/tickets' : '/organizer/tickets?tab=complimentary',
      label: 'Tickets & Inventory',
      desc: can('tickets') ? 'Issued tickets, zones & complimentary allocations' : 'Complimentary pass balances & returns',
      show: can('tickets') || can('free_tickets'),
    },
    { to: '/organizer/orders', label: 'Orders', desc: 'Booking & payment records', show: can('orders') },
    { to: '/organizer/scanner', label: 'Gate Scanner', desc: 'QR & manual ticket verification', show: can('scanner') },
    { to: '/organizer/notifications', label: 'Notifications', desc: 'Alert & activity updates', show: can('notifications') },
    { to: '/organizer/profile', label: 'Profile & Settings', desc: 'Session info & security', show: can('profile') },
  ].filter((item) => item.show);

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/organizer/dashboard' }, { label: 'All Modules' }]}
        title="All Authorized Modules"
        subtitle="Quick index of workspace tools available to your current role."
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--space-3)' }}>
        {links.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="tw-card tw-card-compact tw-card-interactive"
            style={{ textDecoration: 'none', color: 'inherit', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)' }}
          >
            <div>
              <div className="type-headline">{item.label}</div>
              <div className="type-caption" style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{item.desc}</div>
            </div>
            <ArrowRight size={15} strokeWidth={1.5} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}
