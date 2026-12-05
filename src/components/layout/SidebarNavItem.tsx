import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Tooltip } from '../ui/Tooltip';

export interface SidebarNavItemProps {
  to: string;
  label: string;
  icon: ReactNode;
  collapsed: boolean;
  onNavigate?: () => void;
  end?: boolean;
}

/**
 * Reusable sidebar navigation destination link.
 * Renders the ticket-stub cutout surface, notches, and perforation exclusively
 * when active across both expanded and collapsed sidebar modes.
 */
export function SidebarNavItem({
  to,
  label,
  icon,
  collapsed,
  onNavigate,
  end = false,
}: SidebarNavItemProps) {
  const linkNode = (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      aria-label={label}
      className={({ isActive }) =>
        `nav-item nav-ticket-item ${isActive ? 'active is-active' : ''}`.trim()
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="nav-ticket-surface" aria-hidden="true">
              <span className="nav-ticket-perforation" />
            </span>
          )}
          <span className="nav-ticket-icon" aria-hidden="true">
            {icon}
          </span>
          <span className="nav-item-label">{label}</span>
        </>
      )}
    </NavLink>
  );

  if (!collapsed) {
    return linkNode;
  }

  return (
    <Tooltip content={label} side="right" delay={150}>
      {linkNode}
    </Tooltip>
  );
}
