import React, { useEffect, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Calendar,
  ChevronDown,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Ticket,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { MotionPage } from '../../components/motion';
import { Button } from '../../components/ui/Button';
import { ToastProvider } from '../../components/ui/Toast';
import { SidebarNavItem } from '../../components/layout/SidebarNavItem';
import { useOrganizerAuth } from '../../features/organizer/auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS } from '../../features/organizer/auth/organizerPermissions';
import type { OrganizerPermissionResource } from '../../types/organizer';

type OrgNavGroup = 'WORKSPACE' | 'ACCOUNT';

interface OrgNavConfig {
  id: string;
  group: OrgNavGroup;
  label: string;
  to: string;
  resource: OrganizerPermissionResource;
  altResource?: OrganizerPermissionResource;
  icon: ReactNode;
}

const ORG_GROUPS: OrgNavGroup[] = ['WORKSPACE', 'ACCOUNT'];
const ORG_SIDEBAR_KEY = 'tw_organizer_sidebar_collapsed';

function createOrganizerNav(): OrgNavConfig[] {
  const iconProps = { size: 17, strokeWidth: 1.6, 'aria-hidden': true as const };
  return [
    { id: 'dashboard', group: 'WORKSPACE', label: 'Dashboard', to: '/organizer/dashboard', resource: 'dashboard', icon: <LayoutDashboard {...iconProps} /> },
    { id: 'events', group: 'WORKSPACE', label: 'Events', to: '/organizer/events', resource: 'events', icon: <Calendar {...iconProps} /> },
    { id: 'analytics', group: 'WORKSPACE', label: 'Analytics', to: '/organizer/analytics', resource: 'analytics', icon: <BarChart3 {...iconProps} /> },
    { id: 'tickets', group: 'WORKSPACE', label: 'Tickets', to: '/organizer/tickets', resource: 'tickets', icon: <Ticket {...iconProps} /> },
    { id: 'team', group: 'WORKSPACE', label: 'Team', to: '/organizer/staff/workspace', resource: 'team', altResource: 'assignments', icon: <Users {...iconProps} /> },
    { id: 'free-tickets', group: 'WORKSPACE', label: 'Free Tickets', to: '/organizer/free-tickets', resource: 'free_tickets', icon: <TicketPercent {...iconProps} /> },
    { id: 'settings', group: 'ACCOUNT', label: 'Settings', to: '/organizer/profile', resource: 'profile', altResource: 'organization_setup', icon: <Settings {...iconProps} /> },
  ];
}

const ORGANIZER_NAV_ITEMS = createOrganizerNav();

export function OrganizerShell({ children }: { children: React.ReactNode }) {
  const { user, can, logout } = useOrganizerAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(ORG_SIDEBAR_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const roleLabel = user ? ORGANIZER_ROLE_LABELS[user.role] : 'Organizer';
  const homePath = user?.role === 'gate_staff' ? '/organizer/scanner' : '/organizer/dashboard';
  const isCollapsed = collapsed && !mobileOpen;

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(ORG_SIDEBAR_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const activeNav = (() => {
    const p = location.pathname;
    if (
      p.startsWith('/organizer/free-tickets') ||
      p.startsWith('/organizer/tickets/allocations') ||
      (p === '/organizer/tickets' && new URLSearchParams(location.search).get('tab') === 'complimentary')
    ) {
      return ORGANIZER_NAV_ITEMS.find((i) => i.id === 'free-tickets');
    }
    if (p.startsWith('/organizer/tickets') || p.startsWith('/organizer/orders') || p.startsWith('/organizer/scanner')) {
      return ORGANIZER_NAV_ITEMS.find((i) => i.id === 'tickets');
    }
    if (p.startsWith('/organizer/staff/workspace') || p.startsWith('/organizer/assignments')) {
      return ORGANIZER_NAV_ITEMS.find((i) => i.id === 'team');
    }
    if (
      p.startsWith('/organizer/profile') ||
      p.startsWith('/organizer/organizations') ||
      p.startsWith('/organizer/notifications')
    ) {
      return ORGANIZER_NAV_ITEMS.find((i) => i.id === 'settings');
    }
    return [...ORGANIZER_NAV_ITEMS]
      .sort((a, b) => b.to.length - a.to.length)
      .find((item) => p === item.to || p.startsWith(`${item.to}/`));
  })();

  const userInitial = (user?.name ?? roleLabel ?? 'O').trim().charAt(0).toUpperCase();

  return (
    <ToastProvider>
      <div className="app-shell">
        {mobileOpen && (
          <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} aria-hidden="true" />
        )}

        <aside
          className={`app-sidebar ${isCollapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`.trim()}
          aria-label="Organizer primary navigation"
        >
          <div className="sidebar-header">
            <NavLink
              to={homePath}
              className="sidebar-brand"
              onClick={() => setMobileOpen(false)}
            >
              {isCollapsed ? (
                <img
                  src="/assets/brand/ticketwale-icon.png"
                  alt="Ticketwale"
                  className="brand-logo-icon"
                />
              ) : (
                <img
                  src="/assets/brand/ticketwale-logo-light.png"
                  alt="Ticketwale"
                  className="brand-logo-wordmark"
                />
              )}
            </NavLink>

            {mobileOpen && (
              <Button
                iconOnly
                variant="tertiary"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
              >
                <X size={16} strokeWidth={1.5} aria-hidden="true" />
              </Button>
            )}
          </div>

          <nav className="sidebar-nav" aria-label="Organizer workspace modules">
            {ORG_GROUPS.map((group) => {
              const items = ORGANIZER_NAV_ITEMS.filter(
                (item) =>
                  item.group === group &&
                  (can(item.resource) || (item.altResource ? can(item.altResource) : false))
              );
              if (items.length === 0) return null;

              return (
                <div key={group} className="nav-group">
                  {!isCollapsed && (
                    <div className="nav-group-static-label">{group}</div>
                  )}

                  {items.map((item) => (
                    <SidebarNavItem
                      key={item.id}
                      to={item.to}
                      label={item.label}
                      icon={item.icon}
                      collapsed={isCollapsed}
                      onNavigate={() => setMobileOpen(false)}
                    />
                  ))}
                </div>
              );
            })}
          </nav>
        </aside>

        <div className="app-main">
          <header className="app-topbar">
            <div className="topbar-left">
              <Button
                iconOnly
                variant="tertiary"
                className="mobile-menu-btn"
                aria-label="Open navigation menu"
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={18} strokeWidth={1.5} aria-hidden="true" />
              </Button>

              <Button
                iconOnly
                variant="tertiary"
                className="desktop-collapse-btn"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!collapsed}
                tooltip={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={toggleCollapsed}
              >
                {collapsed ? (
                  <PanelLeftOpen size={16} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <PanelLeftClose size={16} strokeWidth={1.5} aria-hidden="true" />
                )}
              </Button>

              <span className="type-footnote topbar-route-crumb" style={{ color: 'var(--text-tertiary)' }}>
                Ticketwale Operations <span aria-hidden="true">&rsaquo;</span>{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {activeNav?.label ?? (location.pathname.includes('/scanner') ? 'Gate Scanner' : 'Dashboard')}
                </strong>
              </span>
            </div>

            <div className="topbar-right">
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="account-trigger tw-org-account-pill"
                  aria-expanded={accountOpen}
                  aria-label="Open Organizer account menu"
                  onClick={() => setAccountOpen((o) => !o)}
                >
                  <span className="tw-org-avatar-dot" aria-hidden="true">{userInitial}</span>
                  <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', lineHeight: 1.2 }}>
                    <span className="type-callout" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                      {user?.name ?? roleLabel}
                    </span>
                    <span className="type-caption" style={{ color: 'var(--text-secondary)' }}>
                      {roleLabel}
                    </span>
                  </div>
                  <ChevronDown size={14} strokeWidth={1.5} style={{ color: 'var(--text-tertiary)', marginLeft: 2 }} aria-hidden="true" />
                </button>

                {accountOpen && (
                  <div
                    className="popover-menu surface-raised"
                    style={{ right: 0, width: 250 }}
                    role="dialog"
                    aria-label="Organizer account profile"
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                      <div className="type-headline">{user?.name ?? roleLabel}</div>
                      <div className="type-footnote">{user?.email}</div>
                      <div className="tw-separator-top" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                        <span className="type-footnote">Role: <strong>{roleLabel}</strong></span>
                        {user?.organizationName && (
                          <span className="type-footnote">Org: <strong>{user.organizationName}</strong></span>
                        )}
                      </div>
                      <Button
                        variant="tertiary"
                        onClick={() => {
                          setAccountOpen(false);
                          navigate('/organizer/profile');
                        }}
                      >
                        Settings
                      </Button>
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

          <main className="page-container">
            <MotionPage routeKey={location.pathname}>{children}</MotionPage>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
