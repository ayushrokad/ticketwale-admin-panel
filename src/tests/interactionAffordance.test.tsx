import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { AppShell } from '../components/layout/AppShell';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { KpiCard } from '../components/ui/KpiCard';
import type { KpiValueItem } from '../types/dashboard';
import { formatScheduleWindow } from '../utils/formatters';

interface SampleRow {
  id: string;
  name: string;
}

const COLUMNS: TableColumn<SampleRow>[] = [
  { key: 'name', header: 'Name', sortValue: (r) => r.name, render: (r) => r.name },
];

describe('Interaction Affordance, Global Row Hover & Adaptive Workspace Sidebar', () => {
  it('applies subtle hover highlight to all data rows while reserving clickable affordances strictly for onRowClick rows', () => {
    const onRowClick = vi.fn();
    const { container, rerender } = render(
      <DataTable
        columns={COLUMNS}
        rows={[{ id: '1', name: 'Clickable Event' }]}
        rowKey={(r) => r.id}
        onRowClick={onRowClick}
        selectable
        selectedKeys={['1']}
        onSelectionChange={vi.fn()}
      />
    );

    const clickableRow = screen.getByText('Clickable Event').closest('tr')!;
    expect(clickableRow).toHaveClass('tw-row-clickable');
    expect(clickableRow).toHaveClass('tw-row-selected');
    expect(clickableRow).toHaveAttribute('tabindex', '0');

    fireEvent.keyDown(clickableRow, { key: 'Enter' });
    expect(onRowClick).toHaveBeenCalledTimes(1);

    rerender(
      <DataTable
        columns={COLUMNS}
        rows={[{ id: '2', name: 'Static Info Row' }]}
        rowKey={(r) => r.id}
      />
    );

    const staticRow = screen.getByText('Static Info Row').closest('tr')!;
    expect(staticRow).not.toHaveClass('tw-row-clickable');
    expect(staticRow).not.toHaveClass('tw-row-placeholder');
    expect(staticRow).not.toHaveAttribute('tabindex');

    rerender(
      <DataTable
        columns={COLUMNS}
        rows={[]}
        rowKey={(r) => r.id}
      />
    );
    expect(container.querySelector('tr.tw-row-placeholder')).toBeInTheDocument();
  });

  it('distinguishes interactive drill-down KpiCards from non-clickable informational KpiCards', () => {
    const drilldownItem: KpiValueItem = {
      id: 'k1',
      label: 'Total Bookings',
      metricSpecId: 'total_bookings',
      valueDisplay: '32,480',
      percentDelta: 12.6,
      status: 'ready',
      freshness: 'Live',
      drilldownPath: '/bookings',
    };

    const staticItem: KpiValueItem = {
      ...drilldownItem,
      id: 'k2',
      label: 'Static Metric',
      drilldownPath: '',
    };

    render(
      <MemoryRouter>
        <KpiCard item={drilldownItem} />
        <KpiCard item={staticItem} />
      </MemoryRouter>
    );

    expect(screen.getByText('Total Bookings').closest('article')).toHaveClass('tw-card-interactive');
    expect(screen.getByText('Static Metric').closest('article')).not.toHaveClass('tw-card-interactive');
  });

  it('persists adaptive Sidebar collapse/expand state, supports expandable category groups, and renders fixed profile footer', () => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        clear: () => store.clear(),
      },
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AuthProvider initialRole="super_admin">
          <AppShell>
            <div>Workspace Content</div>
          </AppShell>
        </AuthProvider>
      </MemoryRouter>
    );

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(collapseBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByLabelText('Signed-in workspace account')).not.toBeInTheDocument();

    // Toggle Overview navigation group collapsed & expanded
    const businessToggle = screen.getByRole('button', { name: 'Business' });
    expect(businessToggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(businessToggle);
    expect(businessToggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(businessToggle);
    expect(businessToggle).toHaveAttribute('aria-expanded', 'true');

    // Toggle sidebar into persistent collapsed icon-only rail
    fireEvent.click(collapseBtn);
    const expandBtn = screen.getByRole('button', { name: 'Expand sidebar' });
    expect(expandBtn).toHaveAttribute('aria-expanded', 'false');
    expect(window.localStorage.getItem('tw_sidebar_collapsed')).toBe('true');
  });

  it('formats readable IST schedules cleanly while preserving ISO tooltip metadata and DataTable density modes', () => {
    const sched = formatScheduleWindow('2026-12-18T17:00:00Z', '2026-12-18T23:30:00Z', 'Asia/Kolkata');
    expect(sched.dateLabel).toContain('Dec 2026');
    expect(sched.rangeLabel).toContain('IST');
    expect(sched.fullTimestampTitle).toContain('2026-12-18T17:00:00Z');

    const { container } = render(
      <DataTable
        columns={[{ key: 'name', header: 'Event', minWidth: 230, render: (r) => r.name }]}
        rows={[{ id: '1', name: 'Sunburn Arena' }]}
        rowKey={(r) => r.id}
        density="compact"
        enableColumnChooser
      />
    );

    const table = container.querySelector('table')!;
    expect(table).toHaveClass('tw-density-compact');
    expect(screen.getByRole('columnheader', { name: 'Event' })).toHaveStyle({ minWidth: '230px' });

    fireEvent.click(screen.getByRole('button', { name: 'Table density: compact' }));
    expect(table).toHaveClass('tw-density-comfortable');
  });
});
