import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CollectionModel,
  ComparisonMode,
  CurrencyCode,
  DashboardFilterState,
  DashboardSnapshot,
  DatePreset,
} from '../../types/dashboard';
import { AppliedFilterChip } from './AppliedFilterChip';
import { FilterButton } from './FilterButton';
import { FilterDrawer } from './FilterDrawer';
import { FormField } from './FormField';
import { DateRangePicker } from './controls/DateRangePicker';
import { SegmentedControl } from './controls/SegmentedControl';
import { SelectField, type SelectOption } from './controls/SelectField';

export const DEFAULT_FILTERS: DashboardFilterState = {
  datePreset: 'last_30d',
  customStart: '',
  customEnd: '',
  comparison: 'previous_period',
  collectionModel: 'all',
  organizationId: 'all',
  eventId: 'all',
  eventCategory: 'all',
  eventStatus: 'all',
  country: 'all',
  state: 'all',
  city: 'all',
  bookingStatus: 'all',
  paymentStatus: 'all',
  ticketCategory: 'all',
  paymentGateway: 'all',
  currency: 'INR',
};

const DATE_PRESET_OPTIONS: SelectOption<DatePreset>[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7d', label: 'Last 7 days' },
  { value: 'last_30d', label: 'Last 30 days' },
  { value: 'last_90d', label: 'Last 90 days' },
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'this_year', label: 'This year' },
  { value: 'custom', label: 'Custom date range' },
];

const COMPARISON_OPTIONS: Array<{ value: ComparisonMode; label: string }> = [
  { value: 'previous_period', label: 'Prev period' },
  { value: 'previous_year', label: 'Prev year' },
  { value: 'none', label: 'None' },
];

const COLLECTION_OPTIONS: Array<{ value: CollectionModel; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'platform', label: 'Platform' },
  { value: 'organizer', label: 'Organizer' },
];

const CURRENCY_OPTIONS: Array<{ value: CurrencyCode; label: string }> = [
  { value: 'INR', label: 'INR (₹)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'AED', label: 'AED' },
];

const EVENT_STATUS_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'Published', label: 'Published' },
  { value: 'Draft', label: 'Draft' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const EVENT_CATEGORY_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All categories' },
  { value: 'Music', label: 'Music' },
  { value: 'Comedy', label: 'Comedy' },
  { value: 'Festival', label: 'Festival' },
  { value: 'Conference', label: 'Conference' },
  { value: 'Sports', label: 'Sports' },
];

const BOOKING_STATUS_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All booking states' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Pending Verification', label: 'Pending Verification' },
  { value: 'Failed', label: 'Failed' },
  { value: 'Cancelled', label: 'Cancelled' },
  { value: 'Refunded', label: 'Refunded' },
];

const PAYMENT_STATUS_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All payment states' },
  { value: 'Captured', label: 'Captured' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Failed', label: 'Failed' },
  { value: 'Refunded', label: 'Refunded' },
];

const TICKET_CATEGORY_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All ticket tiers' },
  { value: 'VIP', label: 'VIP' },
  { value: 'GA', label: 'GA' },
  { value: 'Early Bird', label: 'Early Bird' },
  { value: 'Student', label: 'Student' },
];

const GATEWAY_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All gateways' },
  { value: 'Razorpay', label: 'Razorpay' },
  { value: 'Paytm', label: 'Paytm' },
  { value: 'Stripe', label: 'Stripe' },
  { value: 'Cashfree', label: 'Cashfree' },
];

interface FilterBarProps {
  filters: DashboardFilterState;
  options: DashboardSnapshot['filterOptions'];
  onChange: (next: DashboardFilterState) => void;
  onReset: () => void;
}

export function FilterBar({ filters, options, onChange, onReset }: FilterBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraftState] = useState<DashboardFilterState>(filters);
  const draftRef = useRef<DashboardFilterState>(filters);

  const setDraft = (
    updater:
      | DashboardFilterState
      | ((prev: DashboardFilterState) => DashboardFilterState),
  ) => {
    const next = typeof updater === 'function' ? updater(draftRef.current) : updater;
    draftRef.current = next;
    setDraftState(next);
  };

  useEffect(() => {
    if (drawerOpen) {
      draftRef.current = filters;
      setDraftState(filters);
    }
  }, [drawerOpen, filters]);

  const orgOptions = useMemo<SelectOption[]>(() => {
    const base: SelectOption[] = [{ value: 'all', label: 'All organizations' }];
    return [
      ...base,
      ...options.organizations.map((org) => ({
        value: org.orgRef,
        label: org.name,
      })),
    ];
  }, [options.organizations]);

  const filteredEvents = useMemo(() => {
    if (draft.organizationId === 'all') return options.events;
    const selectedOrg = options.organizations.find((o) => o.orgRef === draft.organizationId);
    if (!selectedOrg) return options.events;
    return options.events.filter((e) => e.organizerName === selectedOrg.name);
  }, [draft.organizationId, options.events, options.organizations]);

  const eventOptions = useMemo<SelectOption[]>(() => {
    const base: SelectOption[] = [{ value: 'all', label: 'All events' }];
    return [
      ...base,
      ...filteredEvents.map((ev) => ({
        value: ev.eventRef,
        label: ev.eventTitle,
        description: ev.city ? `${ev.organizerName} · ${ev.city}` : ev.organizerName,
      })),
    ];
  }, [filteredEvents]);

  const countryOptions = useMemo<SelectOption[]>(() => {
    const base: SelectOption[] = [{ value: 'all', label: 'All countries' }];
    return [...base, ...options.countries.map((c) => ({ value: c, label: c }))];
  }, [options.countries]);

  const stateOptions = useMemo<SelectOption[]>(() => {
    const scopedStates =
      draft.country === 'all'
        ? options.states
        : Array.from(
            new Set(
              options.events
                .filter((ev) => ev.country === draft.country && ev.state)
                .map((ev) => ev.state),
            ),
          );
    const list = scopedStates.length > 0 ? scopedStates : options.states;
    return [
      { value: 'all', label: 'All states' },
      ...list.map((s) => ({ value: s, label: s })),
    ];
  }, [draft.country, options.events, options.states]);

  const cityOptions = useMemo<SelectOption[]>(() => {
    const scopedCities =
      draft.country === 'all' && draft.state === 'all'
        ? options.cities
        : Array.from(
            new Set(
              options.events
                .filter(
                  (ev) =>
                    (draft.country === 'all' || ev.country === draft.country) &&
                    (draft.state === 'all' || ev.state === draft.state) &&
                    Boolean(ev.city),
                )
                .map((ev) => ev.city),
            ),
          );
    const list = scopedCities.length > 0 ? scopedCities : options.cities;
    return [
      { value: 'all', label: 'All cities' },
      ...list.map((c) => ({ value: c, label: c })),
    ];
  }, [draft.country, draft.state, options.cities, options.events]);

  const activeChips = useMemo(() => {
    const list: Array<{ key: keyof DashboardFilterState; label: string; value: string }> = [];
    if (filters.datePreset !== DEFAULT_FILTERS.datePreset) {
      const lbl =
        filters.datePreset === 'custom' && filters.customStart && filters.customEnd
          ? `${filters.customStart} to ${filters.customEnd}`
          : DATE_PRESET_OPTIONS.find((p) => p.value === filters.datePreset)?.label ?? filters.datePreset;
      list.push({ key: 'datePreset', label: 'Date', value: lbl });
    }
    if (filters.comparison !== DEFAULT_FILTERS.comparison) {
      const lbl =
        COMPARISON_OPTIONS.find((c) => c.value === filters.comparison)?.label ?? filters.comparison;
      list.push({ key: 'comparison', label: 'Comparison', value: lbl });
    }
    if (filters.collectionModel !== 'all') {
      list.push({
        key: 'collectionModel',
        label: 'Collection',
        value: filters.collectionModel === 'platform' ? 'Platform' : 'Organizer',
      });
    }
    if (filters.organizationId !== 'all') {
      const orgName =
        options.organizations.find((o) => o.orgRef === filters.organizationId)?.name ??
        filters.organizationId;
      list.push({ key: 'organizationId', label: 'Organization', value: orgName });
    }
    if (filters.eventId !== 'all') {
      const evtTitle =
        options.events.find((e) => e.eventRef === filters.eventId)?.eventTitle ?? filters.eventId;
      list.push({ key: 'eventId', label: 'Event', value: evtTitle });
    }
    if (filters.eventStatus !== 'all') {
      list.push({ key: 'eventStatus', label: 'Event status', value: filters.eventStatus });
    }
    if (filters.eventCategory !== 'all') {
      list.push({ key: 'eventCategory', label: 'Category', value: filters.eventCategory });
    }
    if (filters.bookingStatus !== 'all') {
      list.push({ key: 'bookingStatus', label: 'Booking status', value: filters.bookingStatus });
    }
    if (filters.paymentStatus !== 'all') {
      list.push({ key: 'paymentStatus', label: 'Payment status', value: filters.paymentStatus });
    }
    if (filters.ticketCategory !== 'all') {
      list.push({ key: 'ticketCategory', label: 'Ticket tier', value: filters.ticketCategory });
    }
    if (filters.paymentGateway !== 'all') {
      list.push({ key: 'paymentGateway', label: 'Gateway', value: filters.paymentGateway });
    }
    if (filters.country !== 'all') {
      list.push({ key: 'country', label: 'Country', value: filters.country });
    }
    if (filters.state !== 'all') {
      list.push({ key: 'state', label: 'State', value: filters.state });
    }
    if (filters.city !== 'all') {
      list.push({ key: 'city', label: 'City', value: filters.city });
    }
    if (filters.currency !== DEFAULT_FILTERS.currency) {
      list.push({ key: 'currency', label: 'Currency', value: filters.currency });
    }
    return list;
  }, [filters, options.events, options.organizations]);

  const draftActiveCount = useMemo(() => {
    let count = 0;
    if (draft.datePreset !== DEFAULT_FILTERS.datePreset) count += 1;
    if (draft.comparison !== DEFAULT_FILTERS.comparison) count += 1;
    if (draft.collectionModel !== 'all') count += 1;
    if (draft.organizationId !== 'all') count += 1;
    if (draft.eventId !== 'all') count += 1;
    if (draft.eventStatus !== 'all') count += 1;
    if (draft.eventCategory !== 'all') count += 1;
    if (draft.bookingStatus !== 'all') count += 1;
    if (draft.paymentStatus !== 'all') count += 1;
    if (draft.ticketCategory !== 'all') count += 1;
    if (draft.paymentGateway !== 'all') count += 1;
    if (draft.country !== 'all') count += 1;
    if (draft.state !== 'all') count += 1;
    if (draft.city !== 'all') count += 1;
    if (draft.currency !== DEFAULT_FILTERS.currency) count += 1;
    return count;
  }, [draft]);

  const activePresetLabel =
    DATE_PRESET_OPTIONS.find((p) => p.value === filters.datePreset)?.label ?? 'Last 30 days';
  const activeComparisonLabel =
    COMPARISON_OPTIONS.find((c) => c.value === filters.comparison)?.label ?? 'Prev period';

  const summaryText =
    activeChips.length === 0
      ? `${activePresetLabel} · ${activeComparisonLabel} · All collections · ${filters.currency}`
      : `${activePresetLabel} · ${filters.currency} · ${activeChips.length} active ${activeChips.length === 1 ? 'filter' : 'filters'}`;

  const removeSingleFilter = (key: keyof DashboardFilterState) => {
    const next: DashboardFilterState = { ...filters, [key]: DEFAULT_FILTERS[key] };
    if (key === 'datePreset') {
      next.customStart = '';
      next.customEnd = '';
    }
    if (key === 'organizationId') {
      next.eventId = 'all';
    }
    if (key === 'country') {
      next.state = 'all';
      next.city = 'all';
    }
    if (key === 'state') {
      next.city = 'all';
    }
    onChange(next);
  };

  return (
    <section aria-label="Dashboard filters" className="filter-toolbar">
      <div className="filter-toolbar-row">
        <div className="filter-toolbar-left">
          <FilterButton
            activeCount={activeChips.length}
            expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          />
          <span className="filter-summary-text">{summaryText}</span>
        </div>

        {activeChips.length > 0 ? (
          <div className="filter-toolbar-right">
            <button type="button" className="filter-clear-link" onClick={onReset}>
              Clear all
            </button>
          </div>
        ) : null}
      </div>

      {activeChips.length > 0 ? (
        <div className="filter-applied-strip">
          {activeChips.map((chip) => (
            <AppliedFilterChip
              key={chip.key}
              label={chip.label}
              value={chip.value}
              onRemove={() => removeSingleFilter(chip.key)}
            />
          ))}
        </div>
      ) : null}

      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onApply={() => {
          onChange(draftRef.current);
          setDrawerOpen(false);
        }}
        onReset={() => setDraft(DEFAULT_FILTERS)}
        title="Dashboard Filters"
        subtitle="Filter metrics, financial charts, and tables before applying."
        activeCount={draftActiveCount}
      >
        <div className="filter-drawer-section">
          <h3 className="filter-drawer-section-title">Time &amp; Comparison</h3>
          <FormField id="dash-f-date" label="Date Range">
            <SelectField<DatePreset>
              id="dash-f-date"
              value={draft.datePreset}
              options={DATE_PRESET_OPTIONS}
              onChange={(datePreset) =>
                setDraft((prev) => ({
                  ...prev,
                  datePreset,
                  customStart: datePreset === 'custom' ? prev.customStart : '',
                  customEnd: datePreset === 'custom' ? prev.customEnd : '',
                }))
              }
            />
          </FormField>

          {draft.datePreset === 'custom' ? (
            <FormField id="dash-f-range" label="Custom Window">
              <DateRangePicker
                id="dash-f-range"
                startDate={draft.customStart}
                endDate={draft.customEnd}
                onChange={({ startDate, endDate }) =>
                  setDraft((prev) => ({ ...prev, customStart: startDate, customEnd: endDate }))
                }
              />
            </FormField>
          ) : null}

          <FormField id="dash-f-comp" label="Compare To">
            <SegmentedControl<ComparisonMode>
              value={draft.comparison}
              options={COMPARISON_OPTIONS}
              onChange={(comparison) => setDraft((prev) => ({ ...prev, comparison }))}
              ariaLabel="Compare period"
            />
          </FormField>
        </div>

        <div className="filter-drawer-section">
          <h3 className="filter-drawer-section-title">Collection &amp; Currency</h3>
          <FormField id="dash-f-collection" label="Collection Model">
            <SegmentedControl<CollectionModel>
              value={draft.collectionModel}
              options={COLLECTION_OPTIONS}
              onChange={(collectionModel) => setDraft((prev) => ({ ...prev, collectionModel }))}
              ariaLabel="Collection model"
            />
          </FormField>

          <FormField id="dash-f-currency" label="Display Currency">
            <SegmentedControl<CurrencyCode>
              value={draft.currency}
              options={CURRENCY_OPTIONS}
              onChange={(currency) => setDraft((prev) => ({ ...prev, currency }))}
              ariaLabel="Display currency"
            />
          </FormField>
        </div>

        <div className="filter-drawer-section">
          <h3 className="filter-drawer-section-title">Organization &amp; Events</h3>
          <FormField
            id="dash-f-org"
            label="Organization"
            hint={options.organizations.length === 0 ? 'No verified organizations loaded' : undefined}
          >
            <SelectField
              id="dash-f-org"
              value={draft.organizationId}
              options={orgOptions}
              searchable={options.organizations.length > 5}
              onChange={(organizationId) =>
                setDraft((prev) => ({ ...prev, organizationId, eventId: 'all' }))
              }
            />
          </FormField>

          <FormField
            id="dash-f-event"
            label="Event"
            hint={filteredEvents.length === 0 ? 'No matching events for current selection' : undefined}
          >
            <SelectField
              id="dash-f-event"
              value={draft.eventId}
              options={eventOptions}
              searchable={filteredEvents.length > 5}
              onChange={(eventId) => setDraft((prev) => ({ ...prev, eventId }))}
            />
          </FormField>

          <div className="filter-drawer-grid-2">
            <FormField id="dash-f-ev-status" label="Event Status">
              <SelectField
                id="dash-f-ev-status"
                value={draft.eventStatus}
                options={EVENT_STATUS_OPTIONS}
                onChange={(eventStatus) => setDraft((prev) => ({ ...prev, eventStatus }))}
              />
            </FormField>
            <FormField id="dash-f-ev-cat" label="Category">
              <SelectField
                id="dash-f-ev-cat"
                value={draft.eventCategory}
                options={EVENT_CATEGORY_OPTIONS}
                onChange={(eventCategory) => setDraft((prev) => ({ ...prev, eventCategory }))}
              />
            </FormField>
          </div>
        </div>

        <div className="filter-drawer-section">
          <h3 className="filter-drawer-section-title">Orders &amp; Payments</h3>
          <div className="filter-drawer-grid-2">
            <FormField id="dash-f-bk-status" label="Booking Status">
              <SelectField
                id="dash-f-bk-status"
                value={draft.bookingStatus}
                options={BOOKING_STATUS_OPTIONS}
                onChange={(bookingStatus) => setDraft((prev) => ({ ...prev, bookingStatus }))}
              />
            </FormField>
            <FormField id="dash-f-pay-status" label="Payment Status">
              <SelectField
                id="dash-f-pay-status"
                value={draft.paymentStatus}
                options={PAYMENT_STATUS_OPTIONS}
                onChange={(paymentStatus) => setDraft((prev) => ({ ...prev, paymentStatus }))}
              />
            </FormField>
            <FormField id="dash-f-tier" label="Ticket Tier">
              <SelectField
                id="dash-f-tier"
                value={draft.ticketCategory}
                options={TICKET_CATEGORY_OPTIONS}
                onChange={(ticketCategory) => setDraft((prev) => ({ ...prev, ticketCategory }))}
              />
            </FormField>
            <FormField id="dash-f-gateway" label="Payment Gateway">
              <SelectField
                id="dash-f-gateway"
                value={draft.paymentGateway}
                options={GATEWAY_OPTIONS}
                onChange={(paymentGateway) => setDraft((prev) => ({ ...prev, paymentGateway }))}
              />
            </FormField>
          </div>
        </div>

        <div className="filter-drawer-section">
          <h3 className="filter-drawer-section-title">Location</h3>
          <div className="filter-drawer-grid-2">
            <FormField id="dash-f-country" label="Country">
              <SelectField
                id="dash-f-country"
                value={draft.country}
                options={countryOptions}
                onChange={(country) =>
                  setDraft((prev) => ({ ...prev, country, state: 'all', city: 'all' }))
                }
              />
            </FormField>
            <FormField id="dash-f-state" label="State">
              <SelectField
                id="dash-f-state"
                value={draft.state}
                options={stateOptions}
                onChange={(state) => setDraft((prev) => ({ ...prev, state, city: 'all' }))}
              />
            </FormField>
          </div>
          <FormField id="dash-f-city" label="City">
            <SelectField
              id="dash-f-city"
              value={draft.city}
              options={cityOptions}
              searchable={cityOptions.length > 6}
              onChange={(city) => setDraft((prev) => ({ ...prev, city }))}
            />
          </FormField>
        </div>
      </FilterDrawer>
    </section>
  );
}
