import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { MASTER_NAVIGATION } from '../auth/permissions';
import { Sidebar } from '../components/layout/Sidebar';
import type { PlatformRole } from '../types/auth';

function renderSidebarAt(
  initialEntries: string[],
  options?: { collapsed?: boolean; mobileOpen?: boolean; role?: PlatformRole; onCloseMobile?: () => void }
) {
  const { collapsed = false, mobileOpen = false, role = 'super_admin', onCloseMobile = vi.fn() } = options ?? {};
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider initialRole={role}>
        <div style={{ display: 'flex' }}>
          <Sidebar
            collapsed={collapsed}
            mobileOpen={mobileOpen}
            onToggleCollapse={() => {}}
            onCloseMobile={onCloseMobile}
          />
          <Routes>
            <Route path="*" element={<div data-testid="route-view">route</div>} />
          </Routes>
        </div>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Ticket-shaped Active Sidebar Navigation', () => {
  it('renders the ticket cutout and perforation exclusively on the single active item across all destinations', () => {
    const { container } = renderSidebarAt(['/dashboard']);

    const allNavItems = container.querySelectorAll('.nav-ticket-item');
    expect(allNavItems.length).toBe(MASTER_NAVIGATION.length);

    // Only Dashboard starts active with ticket cutout surface & perforation
    expect(container.querySelectorAll('.nav-ticket-item.is-active')).toHaveLength(1);
    expect(container.querySelectorAll('.nav-ticket-surface')).toHaveLength(1);
    expect(container.querySelectorAll('.nav-ticket-perforation')).toHaveLength(1);

    const dashboardLink = screen.getByRole('link', { name: 'Main Dashboard' });
    expect(dashboardLink).toHaveClass('is-active');
    expect(dashboardLink).toHaveAttribute('aria-current', 'page');

    // Navigate across short and long labels across different groups
    for (const targetLabel of ['Events', 'Financial Management', 'Roles & Permissions', 'Gate Operations']) {
      const targetLink = screen.getByRole('link', { name: targetLabel });
      fireEvent.click(targetLink);
      expect(targetLink).toHaveClass('is-active');
      expect(targetLink).toHaveAttribute('aria-current', 'page');
      expect(targetLink.querySelector('.nav-ticket-surface')).toBeInTheDocument();
      expect(targetLink.querySelector('.nav-ticket-perforation')).toBeInTheDocument();
      expect(dashboardLink).not.toHaveClass('is-active');
      expect(container.querySelectorAll('.nav-ticket-surface')).toHaveLength(1);
    }
  });

  it('keeps parent ticket item active on nested detail routes', () => {
    const nestedCases: Array<[string, string]> = [
      ['/organizations/ORG-SB-001', 'Organizations'],
      ['/events/EVT-SB-101', 'Events'],
      ['/financial-management/reconciliation', 'Financial Management'],
      ['/platform-analytics/bookings', 'Platform Analytics'],
      ['/roles-permissions/super_admin', 'Roles & Permissions'],
    ];

    for (const [route, expectedLabel] of nestedCases) {
      const { container, unmount } = renderSidebarAt([route]);
      const activeLink = screen.getByRole('link', { name: expectedLabel });
      expect(activeLink).toHaveClass('is-active');
      expect(activeLink).toHaveAttribute('aria-current', 'page');
      expect(activeLink.querySelector('.nav-ticket-surface')).toBeInTheDocument();
      expect(container.querySelectorAll('.nav-ticket-surface')).toHaveLength(1);
      unmount();
    }
  });

  it('preserves ticket silhouette, centered icon accent, and accessible labels in collapsed and mobile drawer modes', () => {
    const { container, rerender } = render(
      <MemoryRouter initialEntries={['/bookings']}>
        <AuthProvider initialRole="super_admin">
          <Sidebar
            collapsed
            mobileOpen={false}
            onToggleCollapse={() => {}}
            onCloseMobile={() => {}}
          />
        </AuthProvider>
      </MemoryRouter>
    );

    const aside = container.querySelector('.app-sidebar')!;
    expect(aside).toHaveClass('collapsed');
    const bookingsLink = screen.getByRole('link', { name: 'Bookings & Orders' });
    expect(bookingsLink).toHaveClass('is-active');
    expect(bookingsLink.querySelector('.nav-ticket-surface')).toBeInTheDocument();
    expect(bookingsLink.querySelector('.nav-ticket-perforation')).toBeInTheDocument();
    expect(bookingsLink.querySelector('.nav-ticket-icon')).toBeInTheDocument();

    // Mobile drawer opens expanded even if desktop collapsed preference was enabled
    rerender(
      <MemoryRouter initialEntries={['/bookings']}>
        <AuthProvider initialRole="super_admin">
          <Sidebar
            collapsed
            mobileOpen
            onToggleCollapse={() => {}}
            onCloseMobile={() => {}}
          />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(aside).toHaveClass('mobile-open');
    expect(aside).not.toHaveClass('collapsed');
    expect(screen.getByRole('button', { name: 'Close navigation menu' })).toBeInTheDocument();
  });

  it('respects RBAC visibility rules without changing existing permissions', () => {
    const { container } = renderSidebarAt(['/support'], { role: 'support_executive' });
    expect(screen.getByRole('link', { name: 'Support & Chats' })).toHaveClass('is-active');
    expect(screen.queryByRole('link', { name: 'Roles & Permissions' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Financial Management' })).not.toBeInTheDocument();
    expect(container.querySelectorAll('.nav-ticket-surface')).toHaveLength(1);
  });
});
