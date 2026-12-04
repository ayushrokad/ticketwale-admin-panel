import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  Calendar,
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
import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { MASTER_NAVIGATION } from '../../auth/permissions';
import { useAuth } from '../../auth/AuthContext';
import type { NavCategory } from '../../types/navigation';
import { Button } from '../ui/Button';

const CATEGORIES: NavCategory[] = ['Overview', 'Business', 'Finance', 'Operations', 'Insights', 'Administration'];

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
  const { can } = useAuth();
  const fullLogoSrc = '/assets/brand/ticketwale-logo-dark.png';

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
            tooltip={collapsed ? 'Expand' : 'Collapse'}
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

        <nav className="sidebar-nav">
          {CATEGORIES.map((category) => {
            const items = MASTER_NAVIGATION.filter((item) => item.category === category && can(item.resource));
            if (items.length === 0) return null;
            return (
              <div key={category} className="nav-group">
                <div className="nav-group-title">{category}</div>
                {items.map((item) => (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    onClick={onCloseMobile}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                    title={collapsed ? item.label : undefined}
                  >
                    {getNavIcon(item.id)}
                    <span className="nav-item-label">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-shortcuts">
          <div className="type-caption" style={{ color: 'var(--text-tertiary)' }}>Quick Shortcuts</div>
          {can('dashboard') && (
            <NavLink to="/dashboard" className="nav-item" onClick={onCloseMobile}>
              <LayoutDashboard size={16} strokeWidth={1.5} aria-hidden="true" />
              <span className="nav-item-label">Executive Overview</span>
            </NavLink>
          )}
          {can('finance') && (
            <NavLink to="/financial-management" className="nav-item" onClick={onCloseMobile}>
              <Wallet size={16} strokeWidth={1.5} aria-hidden="true" />
              <span className="nav-item-label">Hybrid Ledger</span>
            </NavLink>
          )}
        </div>
      </aside>
    </>
  );
}
