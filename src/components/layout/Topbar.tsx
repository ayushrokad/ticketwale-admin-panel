import { useState } from 'react';
import { Bell, HelpCircle, Menu, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MASTER_NAVIGATION } from '../../auth/permissions';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../ui/Button';
import { DetailDrawer } from '../ui/DetailDrawer';
import { StatusBadge } from '../ui/StatusBadge';

interface TopbarProps {
  onOpenMobileNav: () => void;
  onOpenSearch: () => void;
}

export function Topbar({ onOpenMobileNav, onOpenSearch }: TopbarProps) {
  const { user, can, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [accountOpen, setAccountOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const activeNav = MASTER_NAVIGATION.find(
    (n) => location.pathname === n.path || location.pathname.startsWith(`${n.path}/`)
  );

  return (
    <>
      <header className="app-topbar">
        <div className="topbar-left">
          <Button
            iconOnly
            variant="tertiary"
            className="mobile-menu-btn"
            aria-label="Open navigation menu"
            onClick={onOpenMobileNav}
          >
            <Menu size={18} strokeWidth={1.5} aria-hidden="true" />
          </Button>

          <button
            type="button"
            className="search-trigger"
            onClick={onOpenSearch}
            aria-label="Search organizations, events, bookings, tickets, alerts"
          >
            <span className="search-trigger-label">
              <Search size={15} strokeWidth={1.5} aria-hidden="true" style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
              <span className="search-trigger-text">Search orgs, events, bookings, tickets…</span>
            </span>
            <span className="search-trigger-kbd" aria-hidden="true">⌘K</span>
          </button>

          {activeNav && (
            <span className="type-footnote topbar-route-crumb" style={{ color: 'var(--text-tertiary)' }}>
              {activeNav.category} / <strong style={{ color: 'var(--text-primary)' }}>{activeNav.label}</strong>
            </span>
          )}
        </div>

        <div className="topbar-right">
          {import.meta.env.DEV && !import.meta.env.VITE_API_BASE_URL && (
            <StatusBadge tone="info" label="Sample Data" />
          )}

          {can('alerts') && (
            <Button iconOnly variant="tertiary" aria-label="Open Alerts Center" tooltip="Alerts Center" onClick={() => navigate('/alerts')}>
              <ShieldAlert size={18} strokeWidth={1.5} aria-hidden="true" />
            </Button>
          )}

          {can('notifications') && (
            <Button iconOnly variant="tertiary" aria-label="Open Notifications" tooltip="Notifications" onClick={() => navigate('/notifications')}>
              <Bell size={18} strokeWidth={1.5} aria-hidden="true" />
            </Button>
          )}

          <Button
            iconOnly
            variant="tertiary"
            aria-label="Open platform guide & keyboard shortcuts"
            tooltip="Help & Reference"
            onClick={() => setHelpOpen(true)}
          >
            <HelpCircle size={18} strokeWidth={1.5} aria-hidden="true" />
          </Button>

          <div style={{ position: 'relative', paddingLeft: 'var(--space-2)', borderLeft: '1px solid var(--separator)' }}>
            <button
              type="button"
              className="account-trigger"
              aria-expanded={accountOpen}
              aria-label="Open Super Admin account menu"
              onClick={() => setAccountOpen((o) => !o)}
            >
              <StatusBadge tone="success" label={user.sessionStatus} />
              <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', lineHeight: 1.2 }}>
                <span className="type-callout" style={{ color: 'var(--text-primary)' }}>{user.displayName}</span>
                <span className="type-footnote" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <ShieldCheck size={12} strokeWidth={1.5} aria-hidden="true" />
                  {user.roleLabel}
                </span>
              </div>
            </button>

            {accountOpen && (
              <div className="popover-menu surface-raised" style={{ right: 0, width: 260 }} role="dialog" aria-label="Administrator account profile">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  <div className="type-headline">{user.displayName}</div>
                  <div className="type-footnote">{user.emailMasked} · {user.department}</div>
                  <div className="tw-separator-top" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                    <span className="type-footnote">Role: <strong>{user.roleLabel}</strong></span>
                    <span className="type-footnote">Session: <strong>{user.sessionStatus}</strong></span>
                  </div>
                  {can('roles') && (
                    <Button variant="tertiary" onClick={() => { setAccountOpen(false); navigate('/roles-permissions'); }}>
                      Manage Roles &amp; Permissions
                    </Button>
                  )}
                  <Button
                    variant="tertiary"
                    onClick={() => {
                      setAccountOpen(false);
                      logout();
                      navigate('/login', { replace: true });
                    }}
                  >
                    Sign out
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <DetailDrawer
        open={helpOpen}
        title="Ticketwale Super Admin Guide"
        subtitle="Hybrid Architecture, Navigation & Data Rules"
        onClose={() => setHelpOpen(false)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 'var(--space-2)', borderBottom: '1px solid var(--separator)' }}>
            <img
              src="/assets/brand/ticketwale-logo-dark.png"
              alt="Ticketwale"
              className="brand-logo-help"
            />
            <span className="type-caption" style={{ color: 'var(--text-tertiary)' }}>
              Super Admin Console
            </span>
          </div>
          <div className="mini-stat">
            <span className="type-footnote">Keyboard Shortcut</span>
            <strong>Press <code className="mono">Ctrl/Cmd + K</code></strong>
            <span className="type-footnote">Open grouped Global Search across all 16 modules &amp; permitted records.</span>
          </div>
          <div className="mini-stat">
            <span className="type-footnote">Hybrid Collection Standard</span>
            <strong>Platform (Model A) vs. Organizer (Model B)</strong>
            <span className="type-footnote">GMV, Platform Cash, Organizer Value, Revenue, Commission, Refunds &amp; Payouts are never merged into one figure.</span>
          </div>
          <div className="mini-stat">
            <span className="type-footnote">Zero vs. Unavailable Semantics</span>
            <strong>0 = Verified Zero · — = Unavailable / Unconfigured</strong>
            <span className="type-footnote">Unconnected data sources render &ldquo;—&rdquo; or clean empty states and never fabricate records or trend curves.</span>
          </div>
        </div>
      </DetailDrawer>
    </>
  );
}
