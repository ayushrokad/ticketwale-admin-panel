import { Bell, CalendarDays, ChartNoAxesCombined, ChevronRight, CircleUserRound, Plus, Settings2, Ticket, Users, Wallet, QrCode, ArrowUpRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import './OrganizerDashboardPage.css';

const previewMetrics = [
  { label: 'Revenue', value: '₹14.82L', icon: Wallet, note: 'Preview value' },
  { label: 'Tickets sold', value: '928', icon: Ticket, note: 'Preview value' },
  { label: 'Active Events', value: '10', icon: CalendarDays, note: 'Preview value' },
  { label: "Today’s Check-ins", value: '180', icon: QrCode, note: 'Preview value' },
];

const quickLinks = [
  { label: 'Events', icon: CalendarDays, path: '/organizer-preview/events', description: 'Create and manage events' },
  { label: 'Analytics', icon: ChartNoAxesCombined, path: '/organizer-preview/analytics', description: 'Track sales and performance' },
  { label: 'Tickets', icon: Ticket, path: '/organizer-preview/tickets', description: 'View ticket inventory' },
  { label: 'Team', icon: Users, path: '/organizer-preview/team', description: 'Manage members and staff' },
];

const moduleNames: Record<string, string> = {
  events: 'Events',
  analytics: 'Analytics',
  tickets: 'Tickets',
  team: 'Team',
};

export function OrganizerDashboardPage() {
  const location = useLocation();
  const selectedModule = location.pathname.split('/').filter(Boolean)[1];

  if (selectedModule && selectedModule !== 'dashboard') {
    const title = moduleNames[selectedModule] ?? 'Organizer workspace';
    return (
      <main className="org-preview-page">
        <div className="org-preview-module">
          <Link className="org-back-link" to="/organizer-preview/dashboard">← Back to dashboard</Link>
          <div className="org-module-icon"><Settings2 size={22} /></div>
          <h1>{title}</h1>
          <p>This module is next in the Organizer Panel build. The dashboard foundation is ready.</p>
          <Link className="org-primary-link" to="/organizer-preview/dashboard">Return to dashboard</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="org-preview-page">
      <header className="org-topbar">
        <Link to="/organizer-preview/dashboard" className="org-brand" aria-label="Ticketwale Organizer dashboard">
          <img src="/assets/brand/ticketwale-icon.png" alt="" />
          <span>Organizer</span>
        </Link>
        <div className="org-topbar-actions">
          <span className="org-preview-pill">Preview data</span>
          <button className="org-icon-button" type="button" aria-label="Notifications" title="Notifications">
            <Bell size={19} />
            <i />
          </button>
          <button className="org-icon-button" type="button" aria-label="Profile" title="Profile">
            <CircleUserRound size={20} />
          </button>
        </div>
      </header>

      <section className="org-welcome-card">
        <div className="org-welcome-copy">
          <span className="org-eyebrow">YOUR ORGANIZER WORKSPACE</span>
          <h1>Welcome back</h1>
          <p>Manage your events, tickets and team from one place.</p>
          <span className="org-organization-label">Organization workspace</span>
        </div>
        <div className="org-welcome-art" aria-hidden="true">
          <div className="org-orbit org-orbit-one" />
          <div className="org-orbit org-orbit-two" />
          <div className="org-ticket-art"><Ticket size={42} strokeWidth={1.35} /></div>
        </div>
      </section>

      <nav className="org-quick-nav" aria-label="Organizer shortcuts">
        {quickLinks.map(({ label, icon: Icon, path, description }) => (
          <Link className="org-quick-link" to={path} key={label}>
            <span className="org-quick-icon"><Icon size={21} strokeWidth={1.8} /></span>
            <span className="org-quick-label">{label}</span>
            <span className="org-quick-description">{description}</span>
          </Link>
        ))}
      </nav>

      <Link to="/organizer-preview/events" className="org-create-event">
        <span className="org-create-icon"><Plus size={23} /></span>
        <span className="org-create-copy">
          <strong>Create New Event</strong>
          <small>Set up your event, zones and tickets.</small>
        </span>
        <ChevronRight size={20} className="org-create-chevron" />
      </Link>

      <section className="org-metrics-section" aria-labelledby="org-metrics-heading">
        <div className="org-section-heading">
          <div>
            <h2 id="org-metrics-heading">Your overview</h2>
            <p>A quick snapshot of your organization.</p>
          </div>
          <span className="org-sample-caption">Sample values from reference screen</span>
        </div>
        <div className="org-metrics-grid">
          {previewMetrics.map(({ label, value, icon: Icon, note }) => (
            <article className="org-metric-card" key={label}>
              <span className="org-metric-icon"><Icon size={21} strokeWidth={1.8} /></span>
              <span className="org-metric-label">{label}</span>
              <strong className="org-metric-value">{value}</strong>
              <span className="org-metric-note">{note}</span>
            </article>
          ))}
        </div>
      </section>

      <footer className="org-dashboard-footer">
        <span>Ticketwale Organizer</span>
        <span>Dashboard preview <ArrowUpRight size={13} /></span>
      </footer>
    </main>
  );
}
