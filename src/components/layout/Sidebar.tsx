import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  ScanLine,
  ShieldAlert,
  Ticket,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { MASTER_NAVIGATION } from '../../auth/permissions';
import { useAuth } from '../../auth/AuthContext';
import type { NavCategory } from '../../types/navigation';
import { Button } from '../ui/Button';
import { Tooltip } from '../ui/Tooltip';

const CATEGORIES: NavCategory[] = ['Overview', 'Business', 'Finance', 'Operations', 'Insights', 'Administration'];
const GROUP_STORAGE_KEY = 'tw_sidebar_groups_v1';

function getNavIcon(id: string): ReactNode {
  const props = { size: 18, strokeWidth: 1.5, 'aria-hidden': true as const };
  switch (id) {
    case 'dashboard': return <LayoutDashboard {...props} />;
    case 'live-activity': return <Activity {...props} />;
    case 'alerts-center': return <ShieldAlert {...props} />;
    case 'organizations': return <Building2 {...props} />;
    case 'events': return <Calendar {...props} />;
    case 'customers': return <Users {...props} />;
    case 'bookings': return <Receipt {...props} />;
    case 'tickets': return <Ticket {...props} />;
    case 'financial-management': return <Wallet {...props} />;
    case 'platform-team': return <UserCog {...props} />;
    case 'gate-operations': return <ScanLine {...props} />;
    case 'support': return <MessageSquare {...props} />;
    case 'notifications': return <Bell {...props} />;
    case 'platform-analytics': return <BarChart3 {...props} />;
    case 'reports': return <FileSpreadsheet {...props} />;
    case 'roles-permissions': return <KeyRound {...props} />;
    default: return <LayoutDashboard {...props} />;
  }
}

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({ collapsed, mobileOpen, onToggleCollapse, onCloseMobile }: SidebarProps) {
  const { user, can } = useAuth();
  const location = useLocation();
  const fullLogoSrc = '/assets/brand/ticketwale-logo-dark.png';

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const defaults: Record<string, boolean> = Object.fromEntries(CATEGORIES.map((c) => [c, true]));
    try {
      const saved = window.localStorage.getItem(GROUP_STORAGE_KEY);
      if (saved) return { ...defaults, ...JSON.parse(saved) };
    } catch {
      // ignore storage restrictions
    }
    return defaults;
  });

  useEffect(() => {
    const activeItem = MASTER_NAVIGATION.find(
      (item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
    );
    if (activeItem) {
      setOpenGroups((prev) => (prev[activeItem.category] ? prev : { ...prev, [activeItem.category]: true }));
    }
  }, [location.pathname]);

  function toggleGroup(category: NavCategory) {
    setOpenGroups((prev) => {
      const next = { ...prev, [category]: !prev[category] };
      try {
        window.localStorage.setItem(GROUP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  }

  const initials = user.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase() || 'SA';

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} aria-hidden="true" />}
      <aside
        className={`app-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`.trim()}
        aria-label="Primary navigation"
      >
        <div className="sidebar-header">
          <NavLink to="/dashboard" className="sidebar-brand" onClick={onCloseMobile}>
            {collapsed ? (
              <img
                src="/assets/brand/ticketwale-icon.png"
                alt="Ticketwale"
                className="brand-logo-icon"
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                <img
                  src={fullLogoSrc}
                  alt="Ticketwale"
                  className="brand-logo-wordmark"
                />
                <span className="sidebar-brand-sub">Super Admin</span>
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
            onClick={onToggleCollapse}
          >
            {collapsed ? <PanelLeftOpen size={16} strokeWidth={1.5} aria-hidden="true" /> : <PanelLeftClose size={16} strokeWidth={1.5} aria-hidden="true" />}
          </Button>

          {mobileOpen && (
            <Button
              iconOnly
              variant="tertiary"
              aria-label="Close navigation menu"
              onClick={onCloseMobile}
            >
              <X size={16} strokeWidth={1.5} aria-hidden="true" />
            </Button>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Workspace modules">
          {CATEGORIES.map((category) => {
            const items = MASTER_NAVIGATION.filter((item) => item.category === category && can(item.resource));
            if (items.length === 0) return null;
            const isExpanded = collapsed || Boolean(openGroups[category]);

            return (
              <div key={category} className="nav-group">
                {!collapsed && (
                  <button
                    type="button"
                    className="nav-group-toggle"
                    aria-expanded={isExpanded}
                    onClick={() => toggleGroup(category)}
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
                  items.map((item) => {
                    const linkNode = (
                      <NavLink
                        key={item.id}
                        to={item.path}
                        onClick={onCloseMobile}
                        aria-label={item.label}
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                      >
                        {getNavIcon(item.id)}
                        <span className="nav-item-label">{item.label}</span>
                      </NavLink>
                    );

                    return collapsed ? (
                      <Tooltip key={item.id} content={item.label} side="right" delay={150}>
                        {linkNode}
                      </Tooltip>
                    ) : (
                      linkNode
                    );
                  })}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer" aria-label="Signed-in workspace account">
          {collapsed ? (
            <Tooltip content={`${user.displayName} (${user.roleLabel})`} side="right" delay={150}>
              <div className="sidebar-profile-card" tabIndex={0}>
                <span className="sidebar-avatar" aria-hidden="true">{initials}</span>
              </div>
            </Tooltip>
          ) : (
            <div className="sidebar-profile-card">
              <span className="sidebar-avatar" aria-hidden="true">{initials}</span>
              <div className="sidebar-footer-meta">
                <span className="type-callout" style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.displayName}
                </span>
                <span className="type-footnote" style={{ color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.roleLabel}
                </span>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
