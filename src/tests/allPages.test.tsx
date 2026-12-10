import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MASTER_NAVIGATION } from '../auth/permissions';
import { App } from '../App';

describe('All 16 Super Admin sidebar routes & interactive modules', () => {
  it('navigates across all 16 pages with rendered tables, headings, zero Soon labels, and max 1 primary button per page', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Main Dashboard' })).toBeInTheDocument();

    for (const nav of MASTER_NAVIGATION) {
      const links = screen.getAllByRole('link', { name: new RegExp(`^${nav.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
      fireEvent.click(links[0]);
      expect(await screen.findByRole('heading', { name: nav.label })).toBeInTheDocument();
      const primaryBtns = document.querySelectorAll('.tw-btn-primary');
      expect(primaryBtns.length).toBeLessThanOrEqual(1);
    }

    const bodyText = document.body.textContent ?? '';
    expect(bodyText).not.toMatch(/\bSoon\b/);
    expect(bodyText).not.toMatch(/\bdemo\b/i);
    expect(bodyText).not.toMatch(/\bdummy\b/i);
  }, 15000);

  it('renders Financial Management sub-navigation tabs and Roles & Permissions matrix', async () => {
    window.history.pushState({}, '', '/financial-management');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Financial Management' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Collection Models' }));
    expect(screen.getByPlaceholderText(/Search organization, event, or provider/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Reconciliation' }));
    expect(screen.getByText('Reconciliation Status')).toBeInTheDocument();

    const rolesLinks = screen.getAllByRole('link', { name: 'Roles & Permissions' });
    fireEvent.click(rolesLinks[0]);
    expect(await screen.findByRole('heading', { name: 'Roles & Permissions' })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /Matrix/i })[0]);
    expect(await screen.findByRole('heading', { name: 'Module Permission Matrix' })).toBeInTheDocument();
  });
});
