import React, { useEffect, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Receipt,
  ShieldCheck,
  Ticket,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { MotionPage } from '../../components/motion';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ToastProvider } from '../../components/ui/Toast';
import { SidebarNavItem } from '../../components/layout/SidebarNavItem';
import { useOrganizerAuth } from '../../features/organizer/auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS } from '../../features/organizer/auth/organizerPermissions';
import type { OrganizerPermissionResource } from '../../types/organizer';

type OrgNavCategory = 'Overview' | 'Event Operations' | 'Team & Setup' | 'Account';

interface OrgNavConfig {
  id: string;
  category: OrgNavCategory;
  label: string;
  to: string;
  resource: OrganizerPermissionResource;
  altResource?: OrganizerPermissionResource;
  icon: ReactNode;
}

const ORG_CATEGORIES: OrgNavCategory[] = ['Overview', 'Event Operations', 'Team & Setup', 'Account'];
const ORG_SIDEBAR_KEY = 'tw_organizer_sidebar_collapsed';

function createOrganizerNav(): OrgNavConfig[] {
  const iconProps = { size: 18, strokeWidth: 1.5, 'aria-hidden': true as const };
  return [
    { id: 'dashboard', category: 'Overview', label: 'Dashboard', to: '/organizer/dashboard', resource: 'dashboard', icon: <LayoutDashboard {...iconProps} /> },
    { id: 'notifications', category: 'Overview', label: 'Notifications', to: '/organizer/notifications', resource: 'notifications', icon: <Bell {...iconProps} /> },
    { id: 'events', category: 'Event Operations', label: 'Events', to: '/organizer/events', resource: 'events', icon: <Calendar {...iconProps} /> },
    { id: 'scanner', category: 'Event Operations', label: 'Gate Scanner', to: '/organizer/scanner', resource: 'scanner', icon: <QrCode {...iconProps} /> },
    { id: 'analytics', category: 'Event Operations', label: 'Analytics', to: '/organizer/analytics', resource: 'analytics', icon: <BarChart3 {...iconProps} /> },
    { id: 'tickets', category: 'Event Operations', label: 'Tickets & Inventory', to: '/organizer/tickets', resource: 'tickets', altResource: 'free_tickets', icon: <Ticket {...iconProps} /> },
    { id: 'orders', category: 'Event Operations', label: 'Orders', to: '/organizer/orders', resource: 'orders', icon: <Receipt {...iconProps} /> },
    { id: 'team', category: 'Team & Setup', label: 'Team Directory', to: '/organizer/staff/workspace', resource: 'team', icon: <Users {...iconProps} /> },
    { id: 'assignments', category: 'Team & Setup', label: 'Staff Assignments', to: '/organizer/assignments', resource: 'assignments', icon: <UserCheck {...iconProps} /> },
    { id: 'organization', category: 'Team & Setup', label: 'Organization Profile', to: '/organizer/organizations/create', resource: 'organization_setup', icon: <Building2 {...iconProps} /> },
    { id: 'profile', category: 'Account', label: 'Profile & Settings', to: '/organizer/profile', resource: 'profile', icon: <User {...iconProps} /> },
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
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Overview: true,
    'Event Operations': true,
    'Team & Setup': true,
    Account: true,
  });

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

  const activeNav = [...ORGANIZER_NAV_ITEMS]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));

  return (
    <ToastProvider>
      <div className="app-shell">
        {mobileOpen && (
          <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} aria-hidden="true" />
        )}

        {/* Matches Super Admin .app-sidebar with ticket-shaped active navigation */}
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <img
                    src="/assets/brand/ticketwale-logo-light.png"
                    alt="Ticketwale"
                    className="brand-logo-wordmark"
                  />
                  <span className="sidebar-brand-sub">{roleLabel}</span>
                </div>
              )}
            </NavLink>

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
            {ORG_CATEGORIES.map((category) => {
              const items = ORGANIZER_NAV_ITEMS.filter(
                (item) =>
                  item.category === category &&
                  (can(item.resource) || (item.altResource ? can(item.altResource) : false))
              );
              if (items.length === 0) return null;
              const isExpanded = isCollapsed || Boolean(openGroups[category]);

              return (
                <div key={category} className="nav-group">
                  {!isCollapsed && (
                    <button
                      type="button"
                      className="nav-group-toggle"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setOpenGroups((prev) => ({ ...prev, [category]: !prev[category] }))
                      }
                    >
                      <span>{category}</span>
                      {isExpanded ? (
                        <ChevronDown size={13} strokeWidth={1.5} aria-hidden="true" />
                      ) : (
                        <ChevronRight size={13} strokeWidth={1.5} aria-hidden="true" />
                      )}
                    </button>
                  )}

                  {isExpanded &&
                    items.map((item) => (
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

        {/* Matches Super Admin .app-main + .app-topbar + .page-container */}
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

              {activeNav && (
                <span className="type-footnote topbar-route-crumb" style={{ color: 'var(--text-tertiary)' }}>
                  {activeNav.category} / <strong style={{ color: 'var(--text-primary)' }}>{activeNav.label}</strong>
                </span>
              )}
            </div>

            <div className="topbar-right">
              {can('notifications') && (
                <Button
                  iconOnly
                  variant="tertiary"
                  aria-label="Notifications"
                  tooltip="Notifications"
                  onClick={() => navigate('/organizer/notifications')}
                >
                  <Bell size={18} strokeWidth={1.5} aria-hidden="true" />
                </Button>
              )}

              <div style={{ position: 'relative', paddingLeft: 'var(--space-2)', borderLeft: '1px solid var(--separator)' }}>
                <button
                  type="button"
                  className="account-trigger"
                  aria-expanded={accountOpen}
                  aria-label="Open Organizer account menu"
                  onClick={() => setAccountOpen((o) => !o)}
                >
                  <StatusBadge tone="success" label="Active Session" />
                  <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', lineHeight: 1.2 }}>
                    <span className="type-callout" style={{ color: 'var(--text-primary)' }}>
                      {user?.name ?? roleLabel}
                    </span>
                    <span className="type-footnote" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      <ShieldCheck size={12} strokeWidth={1.5} aria-hidden="true" />
                      {roleLabel}
                    </span>
                  </div>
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
                        Profile &amp; Settings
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
