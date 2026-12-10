import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { NavLink } from 'react-router-dom';
import { motionTransitions } from '../motion';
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
  const prefersReduced = useReducedMotion();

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
            <motion.span
              className="nav-ticket-surface"
              aria-hidden="true"
              initial={prefersReduced ? false : { opacity: 0.7, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={motionTransitions.fast}
            >
              <span className="nav-ticket-perforation" />
            </motion.span>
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
