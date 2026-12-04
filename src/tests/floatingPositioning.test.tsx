import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from '../components/ui/Pagination';
import { DatePicker, MultiSelect, SelectField } from '../components/ui/controls';
import { DataTable } from '../components/ui/DataTable';

describe('Global Smart Popover & Overflow-Aware Positioning System', () => {
  it('renders Pagination Rows SelectField inside a Floating UI Portal outside overflow containers', () => {
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    const { container } = render(
      <div style={{ overflow: 'hidden', maxHeight: 80 }}>
        <Pagination
          page={1}
          pageSize={10}
          totalItems={50}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </div>
    );

    const rowsTrigger = screen.getByRole('combobox', { name: 'Rows per page' });
    fireEvent.click(rowsTrigger);

    // Portal renders outside the clipped overflow parent into document.body
    const listbox = screen.getByRole('listbox');
    expect(container.contains(listbox)).toBe(false);
    expect(listbox.closest('.tw-floating-popup')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: '25' }));
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('supports portal-based SmartPopover across SelectField, MultiSelect, DatePicker, and DataTable Columns menu with Escape closing', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <div>
        <SelectField
          ariaLabel="Gateway"
          value="all"
          options={[
            { value: 'all', label: 'All Gateways' },
            { value: 'razorpay', label: 'Razorpay Route' },
          ]}
          onChange={onSelect}
        />
        <MultiSelect
          ariaLabel="Statuses"
          values={['paid']}
          options={[
            { value: 'paid', label: 'Verified Paid' },
            { value: 'pending', label: 'Pending' },
          ]}
          onChange={vi.fn()}
        />
        <DatePicker ariaLabel="Settlement Date" value="" onChange={vi.fn()} />
        <DataTable
          columns={[{ key: 'ref', header: 'TXN Ref', render: (r: { ref: string }) => r.ref }]}
          rows={[{ ref: 'TXN-1' }]}
          rowKey={(r) => r.ref}
          enableColumnChooser
        />
      </div>
    );

    // DataTable Columns chooser opens via Portal
    fireEvent.click(screen.getByRole('button', { name: 'Toggle table columns' }));
    const colMenu = screen.getByRole('menu', { name: 'Visible columns' });
    expect(container.contains(colMenu)).toBe(false);
    expect(colMenu).toHaveClass('tw-floating-popup');

    // Escape closes active popover
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: 'Visible columns' })).not.toBeInTheDocument();

    // DatePicker dialog opens via Portal
    fireEvent.click(screen.getByRole('button', { name: 'Settlement Date' }));
    const calDialog = screen.getByRole('dialog', { name: 'Choose date' });
    expect(container.contains(calDialog)).toBe(false);
    expect(calDialog).toHaveClass('tw-floating-popup');
  });
});
