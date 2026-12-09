import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';
import { DEFAULT_FILTERS, FilterBar } from '../components/ui/FilterBar';
import { ModuleFilterBar } from '../components/ui/ModuleFilterBar';
import {
  Checkbox,
  CurrencyField,
  DatePicker,
  MultiSelect,
  NumberField,
  RadioGroup,
  SelectField,
  Switch,
} from '../components/ui/controls';

describe('Compact Filter UX, Right FilterDrawer & Custom Controls', () => {
  it('keeps dashboard filters compact, isolates draft changes until Apply, and never shows (0) empty counts', () => {
    const onChange = vi.fn();
    const onReset = vi.fn();

    const { container } = render(
      <FilterBar
        filters={DEFAULT_FILTERS}
        options={{
          organizations: [],
          events: [],
          countries: [],
          states: [],
          cities: [],
        }}
        onChange={onChange}
        onReset={onReset}
      />,
    );

    // Zero native <select> elements
    expect(container.querySelectorAll('select').length).toBe(0);

    // Compact toolbar trigger exists cleanly with no permanent filter panel box
    const trigger = screen.getByRole('button', { name: 'Filters' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Open drawer
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Dashboard Filters' });
    expect(dialog).toBeInTheDocument();
    expect(dialog.textContent).not.toMatch(/\(0\)/);

    // Modify draft inside drawer (Collection Model -> Platform)
    const platformTab = screen.getByRole('tab', { name: 'Platform' });
    fireEvent.click(platformTab);
    expect(onChange).not.toHaveBeenCalled();

    // Cancel discards draft cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog', { name: 'Dashboard Filters' })).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    // Re-open, select Organizer, then Apply Filters
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Organizer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply Filters' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ collectionModel: 'organizer' }),
    );
  });

  it('renders active filter chips & removable actions on active filters', () => {
    const onChange = vi.fn();
    const onReset = vi.fn();

    render(
      <FilterBar
        filters={{
          ...DEFAULT_FILTERS,
          collectionModel: 'platform',
          currency: 'USD',
        }}
        options={{
          organizations: [{ orgRef: 'ORG-1', name: 'LiveNation IN' }],
          events: [],
          countries: ['India'],
          states: ['Maharashtra'],
          cities: ['Mumbai'],
        }}
        onChange={onChange}
        onReset={onReset}
      />,
    );

    expect(screen.getByLabelText('2 active filters')).toHaveTextContent('2');
    fireEvent.click(screen.getByRole('button', { name: /Remove Collection filter/i }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ collectionModel: 'all', currency: 'USD' }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('keeps ModuleFilterBar in compact drawer mode with draft Apply isolation and strips trailing (0)', () => {
    const onChange = vi.fn();
    const onReset = vi.fn();

    render(
      <ModuleFilterBar
        fields={[
          { key: 'search', label: 'Search', type: 'text', placeholder: 'Type query' },
          {
            key: 'status',
            label: 'Status',
            type: 'select',
            options: [
              { value: 'all', label: 'All statuses (0)' },
              { value: 'Open', label: 'Open' },
            ],
          },
        ]}
        values={{ search: '', status: 'all' }}
        onChange={onChange}
        onReset={onReset}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    expect(document.body.textContent).not.toMatch(/\(0\)/);

    const statusBtn = screen.getByRole('combobox');
    fireEvent.click(statusBtn);
    fireEvent.click(screen.getByRole('option', { name: 'Open' }));

    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Apply Filters' }));
    expect(onChange).toHaveBeenCalledWith('status', 'Open');
  });

  it('supports SelectField search & empty disabled state, MultiSelect, Checkbox indeterminate, RadioGroup, Switch, DatePicker & Numeric filtering', () => {
    const onSelectChange = vi.fn();
    const onMultiChange = vi.fn();
    const onRadioChange = vi.fn();
    const onSwitchChange = vi.fn();
    const onDateChange = vi.fn();
    const onNumChange = vi.fn();
    const onCurChange = vi.fn();

    const { rerender } = render(
      <div>
        <SelectField
          ariaLabel="Empty Select"
          value=""
          options={[]}
          onChange={onSelectChange}
        />
        <SelectField
          ariaLabel="Searchable Select"
          value="a"
          searchable
          options={[
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
            { value: 'c', label: 'Gamma' },
          ]}
          onChange={onSelectChange}
        />
        <MultiSelect
          ariaLabel="Categories Multi"
          values={['music']}
          options={[
            { value: 'music', label: 'Music' },
            { value: 'sports', label: 'Sports' },
          ]}
          onChange={onMultiChange}
        />
        <Checkbox
          checked={false}
          indeterminate
          label="Partial rows"
          onChange={() => {}}
        />
        <RadioGroup
          ariaLabel="Collection Radio"
          value="platform"
          options={[
            { value: 'platform', label: 'Platform' },
            { value: 'organizer', label: 'Organizer' },
          ]}
          onChange={onRadioChange}
        />
        <Switch checked={false} label="Internal Note" onChange={onSwitchChange} />
        <DatePicker ariaLabel="Effective Date" value="" onChange={onDateChange} />
        <NumberField ariaLabel="Capacity" value="" onChange={onNumChange} />
        <CurrencyField ariaLabel="Fee Cap" value="" onChange={onCurChange} />
      </div>,
    );

    const emptyCombo = screen.getByRole('combobox', { name: 'Empty Select' });
    expect(emptyCombo).toBeDisabled();
    expect(emptyCombo).toHaveTextContent('No options available');

    const searchCombo = screen.getByRole('combobox', { name: 'Searchable Select' });
    fireEvent.click(searchCombo);
    const filterInput = screen.getByLabelText('Filter options...');
    fireEvent.change(filterInput, { target: { value: 'gam' } });
    fireEvent.click(screen.getByRole('option', { name: 'Gamma' }));
    expect(onSelectChange).toHaveBeenCalledWith('c');

    const multiBtn = screen.getByRole('button', { name: 'Categories Multi' });
    fireEvent.click(multiBtn);
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
    expect(onMultiChange).toHaveBeenCalledWith(['music', 'sports']);

    const cb = screen.getByRole('checkbox', { name: 'Partial rows' });
    expect(cb).toHaveAttribute('aria-checked', 'mixed');

    fireEvent.click(screen.getByRole('radio', { name: 'Organizer' }));
    expect(onRadioChange).toHaveBeenCalledWith('organizer');

    fireEvent.click(screen.getByRole('switch', { name: 'Internal Note' }));
    expect(onSwitchChange).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: 'Effective Date' }));
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(onDateChange).toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Capacity'), { target: { value: '45abc0' } });
    expect(onNumChange).toHaveBeenCalledWith('450');

    fireEvent.change(screen.getByLabelText('Fee Cap'), { target: { value: '99.1234' } });
    expect(onCurChange).toHaveBeenCalledWith('99.12');

    rerender(<div />);
  });

  it('renders uploaded Ticketwale PNG logos properly on dark charcoal sidebar, collapsed icon, guide drawer, and excludes dark/contrast toggles', () => {
    const { rerender } = render(
      <MemoryRouter>
        <AuthProvider>
          <Sidebar
            collapsed={false}
            mobileOpen={false}
            onToggleCollapse={() => {}}
            onCloseMobile={() => {}}
          />
          <Topbar
            onOpenMobileNav={() => {}}
            onOpenSearch={() => {}}
          />
        </AuthProvider>
      </MemoryRouter>,
    );

    const sidebarLogo = screen.getByAltText('Ticketwale') as HTMLImageElement;
    expect(sidebarLogo.getAttribute('src')).toBe('/assets/brand/ticketwale-logo-light.png');

    expect(screen.queryByRole('button', { name: /dark mode/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /contrast/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Open platform guide/i }));
    const guideImgs = screen.getAllByAltText('Ticketwale') as HTMLImageElement[];
    expect(guideImgs.some((img) => img.className.includes('brand-logo-help') && img.getAttribute('src') === '/assets/brand/ticketwale-logo-dark.png')).toBe(true);

    rerender(
      <MemoryRouter>
        <AuthProvider>
          <Sidebar
            collapsed
            mobileOpen={false}
            onToggleCollapse={() => {}}
            onCloseMobile={() => {}}
          />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(screen.getByAltText('Ticketwale').getAttribute('src')).toBe(
      '/assets/brand/ticketwale-icon.png',
    );
  });
});
