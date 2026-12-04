import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { KpiCard } from '../components/ui/KpiCard';
import type { KpiValueItem } from '../types/dashboard';

interface SampleRow {
  id: string;
  name: string;
}

const COLUMNS: TableColumn<SampleRow>[] = [
  { key: 'name', header: 'Name', sortValue: (r) => r.name, render: (r) => r.name },
];

describe('Interaction Affordance & Hover Semantics', () => {
  it('applies tw-row-clickable and keyboard Enter/Space support ONLY when onRowClick is provided', () => {
    const onRowClick = vi.fn();
    const { rerender } = render(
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
    expect(staticRow).not.toHaveAttribute('tabindex');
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

    const interactiveCard = screen.getByText('Total Bookings').closest('article')!;
    const infoCard = screen.getByText('Static Metric').closest('article')!;

    expect(interactiveCard).toHaveClass('tw-card-interactive');
    expect(infoCard).not.toHaveClass('tw-card-interactive');
  });
});
