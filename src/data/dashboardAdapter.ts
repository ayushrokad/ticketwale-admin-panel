import type { PlatformRole } from '../types/auth';
import type {
  ActivityFeedItem,
  AlertItem,
  BookingStatusSlice,
  DashboardFilterState,
  DashboardSnapshot,
  FinancialSeriesPoint,
  InventoryEventSummary,
  KpiValueItem,
  MaskedBookingRow,
  MaskedPayoutRow,
  MaskedRefundRow,
  MaskedTransactionRow,
  OrganizationSummary,
} from '../types/dashboard';
import { canViewFinancialAmounts } from '../auth/permissions';
import { ENV_CONFIG } from '../config/envConfig';
import { API_CONFIG } from './apiConfig';
import { bucketFinancialSeries } from './dataDerivation';
import { aggregateSingleCurrencyAmounts } from './dataQualityAudit';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import { buildAuthHeaders } from '../services/apiClient';
import { computePercentDelta, formatCurrency, formatNumber } from '../utils/formatters';

type EndpointOutcome<T> =
  | { state: 'ok'; data: T }
  | { state: 'unavailable'; reason: string }
  | { state: 'error'; message: string };

interface FinancialsPayload {
  gmv?: number | null;
  previousGmv?: number | null;
  platformCollectedCash?: number | null;
  platformCollectionCount?: number;
  organizerCollectedValue?: number | null;
  organizerCollectionCount?: number;
  eventOverrideCount?: number;
  rulesConfirmed?: boolean;
  recognizedPlatformRevenue?: number | null;
  previousPlatformRevenue?: number | null;
  commissionAssessed?: number | null;
  commissionCollected?: number | null;
  commissionReceivable?: number | null;
  organizerNetPayable?: number | null;
  outstandingSettlement?: number | null;
  gatewayCharges?: number | null;
  taxesCollected?: number | null;
  discounts?: number | null;
  averageOrderValue?: number | null;
  paymentSuccessRatePct?: number | null;
  series?: FinancialSeriesPoint[];
}

interface OrdersPayload {
  totalBookings?: number | null;
  previousBookings?: number | null;
  attempts?: number;
  confirmed?: number;
  pending?: number;
  failed?: number;
  cancelled?: number;
  refunded?: number;
  partialRefunds?: number;
  conversionRatePct?: number | null;
  abandonmentRatePct?: number | null;
  ticketsPerBooking?: number | null;
  distribution?: BookingStatusSlice[];
  recentBookings?: MaskedBookingRow[];
  recentTransactions?: MaskedTransactionRow[];
}

interface InventoryPayload {
  ticketsSold?: number | null;
  previousTicketsSold?: number | null;
  activeEventsCount?: number | null;
  previousActiveEventsCount?: number | null;
  totalCapacity?: number;
  sold?: number;
  available?: number;
  reserved?: number;
  free?: number;
  utilizationPct?: number;
  sellThroughPct?: number;
  soldOutEventsCount?: number;
  lowInventoryEventsCount?: number;
  events?: InventoryEventSummary[];
}

interface OrganizationsPayload {
  totalOrganizations?: number | null;
  previousOrganizations?: number | null;
  activeOrganizations?: number | null;
  previousActiveOrganizations?: number | null;
  items?: OrganizationSummary[];
}

interface CustomersPayload {
  totalCustomers?: number | null;
  previousCustomers?: number | null;
  activeCustomers?: number | null;
  previousActiveCustomers?: number | null;
  newCustomers?: number;
  firstTimeBuyers?: number;
  returningBuyers?: number;
  repeatRatePct?: number | null;
  topCities?: Array<{ city: string; bookings: number; gmv: number }>;
}

interface GatesPayload {
  todayCheckIns?: number | null;
  previousTodayCheckIns?: number | null;
  totalCheckIns?: number;
  checkInRatePct?: number | null;
  remainingEligible?: number;
  scanOutcomes?: {
    valid: number;
    usedDuplicate: number;
    invalid: number;
    wrongEvent: number;
    expired: number;
  };
}

interface SettlementsPayload {
  completedRefunds?: number | null;
  pendingRefunds?: number | null;
  completedPayouts?: number | null;
  pendingPayouts?: number | null;
  recentRefunds?: MaskedRefundRow[];
  recentPayouts?: MaskedPayoutRow[];
}

interface ActivityPayload {
  recentActivity?: ActivityFeedItem[];
  alerts?: AlertItem[];
}

interface HealthPayload {
  monitored?: boolean;
  message?: string;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function buildFilterQuery(filters: DashboardFilterState): string {
  const p = new URLSearchParams();
  p.set('datePreset', filters.datePreset);
  if (filters.datePreset === 'custom') {
    p.set('start', filters.customStart);
    p.set('end', filters.customEnd);
  }
  p.set('comparison', filters.comparison);
  p.set('collectionModel', filters.collectionModel);
  p.set('currency', filters.currency);
  if (filters.organizationId) p.set('organizationId', filters.organizationId);
  if (filters.eventId) p.set('eventId', filters.eventId);
  if (filters.eventStatus) p.set('eventStatus', filters.eventStatus);
  if (filters.country) p.set('country', filters.country);
  if (filters.state) p.set('state', filters.state);
  if (filters.city) p.set('city', filters.city);
  return p.toString();
}

async function queryEndpoint<T>(
  baseUrl: string,
  path: string,
  query: string,
  documentedStatus: string,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
  tokenOverride?: string | null
): Promise<EndpointOutcome<T>> {
  const { headers, blockedDevToken } = buildAuthHeaders(tokenOverride, {
    Accept: 'application/json',
  });
  if (blockedDevToken) {
    return {
      state: 'error',
      message: 'Session authorization blocked: development session token cannot access live API endpoints.',
    };
  }

  try {
    const res = await fetchImpl(`${baseUrl}${path}?${query}`, {
      method: 'GET',
      headers,
      signal,
    });
    if (res.status === 401 || res.status === 403) {
      return {
        state: 'error',
        message: `Session authorization required for ${path} (HTTP ${res.status}). Sign in again with an active account.`,
      };
    }
    if (res.status === 404 || res.status === 501) {
      return { state: 'unavailable', reason: documentedStatus };
    }
    if (!res.ok) {
      return {
        state: 'error',
        message: `Request to ${path} failed with HTTP ${res.status}.`,
      };
    }
    const data = (await res.json()) as T;
    return { state: 'ok', data };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      state: 'error',
      message: err instanceof Error ? err.message : `Unable to reach ${path}.`,
    };
  }
}

export function buildUnconfiguredSnapshot(
  _filters: DashboardFilterState,
  role: PlatformRole
): DashboardSnapshot {
  const canSeeMoney = canViewFinancialAmounts(role);

  return {
    lastUpdated: nowTimeLabel(),
    backendConnected: false,
    filterOptions: {
      organizations: [],
      events: [],
      countries: [],
      states: [],
      cities: [],
    },
    executiveKpis: [
      {
        id: 'gmv',
        label: 'Gross Merchandise Value',
        metricSpecId: 'gmv',
        valueDisplay: null,
        numericValue: null,
        status: canSeeMoney ? 'unavailable' : 'masked',
        unavailableReason: API_CONFIG.endpoints.orders.documentedStatus,
        freshness: 'Not connected',
        drilldownPath: '/bookings',
      },
      {
        id: 'platform_revenue',
        label: 'Platform Revenue',
        metricSpecId: 'platform_revenue',
        valueDisplay: null,
        numericValue: null,
        status: canSeeMoney ? 'pending_rules' : 'masked',
        unavailableReason: 'Requires confirmed commission and fee rules.',
        freshness: 'Not configured',
        drilldownPath: '/financial-management',
      },
      {
        id: 'total_bookings',
        label: 'Total Bookings',
        metricSpecId: 'total_bookings',
        valueDisplay: null,
        numericValue: null,
        status: 'unavailable',
        unavailableReason: API_CONFIG.endpoints.orders.documentedStatus,
        freshness: 'Not connected',
        drilldownPath: '/bookings',
      },
      {
        id: 'tickets_sold',
        label: 'Tickets Sold',
        metricSpecId: 'tickets_sold',
        valueDisplay: null,
        numericValue: null,
        status: 'unavailable',
        unavailableReason: API_CONFIG.endpoints.inventory.documentedStatus,
        freshness: 'Not connected',
        drilldownPath: '/tickets',
      },
      {
        id: 'total_organizations',
        label: 'Total Organizers',
        metricSpecId: 'total_organizations',
        valueDisplay: null,
        numericValue: null,
        status: 'unavailable',
        unavailableReason: API_CONFIG.endpoints.organizations.documentedStatus,
        freshness: 'Not connected',
        drilldownPath: '/organizations',
      },
      {
        id: 'active_organizations',
        label: 'Active Organizers',
        metricSpecId: 'active_organizations',
        valueDisplay: null,
        numericValue: null,
        status: 'unavailable',
        unavailableReason: API_CONFIG.endpoints.organizations.documentedStatus,
        freshness: 'Not connected',
        drilldownPath: '/organizations',
      },
      {
        id: 'active_events',
        label: 'Active Events',
        metricSpecId: 'active_events',
        valueDisplay: null,
        numericValue: null,
        status: 'unavailable',
        unavailableReason: API_CONFIG.endpoints.inventory.documentedStatus,
        freshness: 'Not connected',
        drilldownPath: '/events',
      },
      {
        id: 'total_customers',
        label: 'Total Customers',
        metricSpecId: 'total_customers',
        valueDisplay: null,
        numericValue: null,
        status: 'unavailable',
        unavailableReason: API_CONFIG.endpoints.customers.documentedStatus,
        freshness: 'Not connected',
        drilldownPath: '/customers',
      },
      {
        id: 'active_customers',
        label: 'Active Customers',
        metricSpecId: 'active_customers',
        valueDisplay: null,
        numericValue: null,
        status: 'unavailable',
        unavailableReason: API_CONFIG.endpoints.customers.documentedStatus,
        freshness: 'Not connected',
        drilldownPath: '/customers',
      },
      {
        id: 'todays_checkins',
        label: "Today's Check-ins",
        metricSpecId: 'todays_checkins',
        valueDisplay: null,
        numericValue: null,
        status: 'unavailable',
        unavailableReason: API_CONFIG.endpoints.gates.documentedStatus,
        freshness: 'Not connected',
        drilldownPath: '/gate-operations',
      },
    ],
    financialSeriesState: {
      status: 'unavailable',
      points: [],
      reason: API_CONFIG.endpoints.financials.documentedStatus,
    },
    hybridComparison: {
      status: 'unavailable',
      reason: API_CONFIG.endpoints.financials.documentedStatus,
      platformCollectionCount: 0,
      platformCollectedCash: 0,
      organizerCollectionCount: 0,
      organizerCollectedValue: 0,
      eventOverrideCount: 0,
    },
    financialPosition: {
      status: 'unavailable',
      recognizedPlatformRevenue: null,
      commissionAssessed: null,
      commissionCollected: null,
      commissionReceivable: null,
      organizerNetPayable: null,
      outstandingSettlement: null,
      completedRefunds: null,
      pendingRefunds: null,
      completedPayouts: null,
      pendingPayouts: null,
      gatewayCharges: null,
      taxesCollected: null,
      discounts: null,
      averageOrderValue: null,
      paymentSuccessRate: null,
    },
    bookingStats: {
      status: 'unavailable',
      reason: API_CONFIG.endpoints.orders.documentedStatus,
      attempts: 0,
      confirmed: 0,
      pending: 0,
      failed: 0,
      cancelled: 0,
      refunded: 0,
      partialRefunds: 0,
      conversionRate: null,
      abandonmentRate: null,
      ticketsPerBooking: null,
      distribution: [],
    },
    inventorySummary: {
      status: 'unavailable',
      reason: API_CONFIG.endpoints.inventory.documentedStatus,
      totalCapacity: 0,
      sold: 0,
      available: 0,
      reserved: 0,
      free: 0,
      utilizationPct: 0,
      sellThroughPct: 0,
      soldOutEventsCount: 0,
      lowInventoryEventsCount: 0,
      negativeInventoryCount: 0,
      events: [],
    },
    topOrganizations: {
      status: 'unavailable',
      rows: [],
      reason: API_CONFIG.endpoints.organizations.documentedStatus,
    },
    customerInsights: {
      status: 'unavailable',
      reason: API_CONFIG.endpoints.customers.documentedStatus,
      totalCustomers: 0,
      newCustomers: 0,
      firstTimeBuyers: 0,
      returningBuyers: 0,
      repeatRatePct: null,
      ltvStatus: 'BUSINESS_DECISION_REQUIRED',
      activeRuleStatus: 'BUSINESS_DECISION_REQUIRED',
      topCities: [],
    },
    gateOperations: {
      status: 'unavailable',
      reason: API_CONFIG.endpoints.gates.documentedStatus,
      todayCheckIns: 0,
      totalCheckIns: 0,
      checkInRatePct: null,
      remainingEligible: 0,
      scanOutcomes: { valid: 0, usedDuplicate: 0, invalid: 0, wrongEvent: 0, expired: 0 },
    },
    tables: {
      recentBookings: {
        status: 'unavailable',
        rows: [],
        reason: API_CONFIG.endpoints.orders.documentedStatus,
      },
      recentTransactions: {
        status: 'unavailable',
        rows: [],
        reason: 'Payment Verification API endpoint is not configured.',
      },
      recentRefunds: {
        status: 'unavailable',
        rows: [],
        reason: API_CONFIG.endpoints.settlements.documentedStatus,
      },
      recentPayouts: {
        status: 'unavailable',
        rows: [],
        reason: API_CONFIG.endpoints.settlements.documentedStatus,
      },
    },
    recentActivity: {
      status: 'unavailable',
      rows: [],
      reason: API_CONFIG.endpoints.activity.documentedStatus,
    },
    alerts: {
      status: 'unavailable',
      rows: [],
      reason: 'Alert detectors require connected payment, refund, payout, and inventory streams.',
    },
    systemHealth: {
      status: 'unavailable',
      monitored: false,
      message: API_CONFIG.endpoints.systemHealth.documentedStatus,
    },
  };
}

function makeNumericKpi(
  id: string,
  label: string,
  metricSpecId: string,
  drilldownPath: string,
  outcome: EndpointOutcome<unknown>,
  val: number | null | undefined,
  prevVal: number | null | undefined,
  filters: DashboardFilterState,
  opts: { currency?: boolean; masked?: boolean; pendingRules?: boolean; unverifiedReason?: string }
): KpiValueItem {
  if (opts.masked) {
    return {
      id,
      label,
      metricSpecId,
      valueDisplay: null,
      numericValue: null,
      status: 'masked',
      unavailableReason: 'Restricted to Executive & Finance roles',
      freshness: 'Role restricted',
      drilldownPath,
    };
  }
  if (opts.pendingRules) {
    return {
      id,
      label,
      metricSpecId,
      valueDisplay: null,
      numericValue: null,
      status: 'pending_rules',
      unavailableReason: 'Requires confirmed commission and fee rules.',
      freshness: 'Not configured',
      drilldownPath,
    };
  }
  if (outcome.state === 'error') {
    return {
      id,
      label,
      metricSpecId,
      valueDisplay: null,
      numericValue: null,
      status: 'error',
      unavailableReason: outcome.message,
      errorMessage: outcome.message,
      freshness: 'Request failed',
      drilldownPath,
    };
  }
  if (outcome.state === 'unavailable' || val === null || val === undefined || !Number.isFinite(val)) {
    return {
      id,
      label,
      metricSpecId,
      valueDisplay: null,
      numericValue: null,
      status: 'unavailable',
      unavailableReason: outcome.state === 'unavailable' ? outcome.reason : (opts.unverifiedReason ?? 'Unavailable from backend'),
      freshness: 'Unavailable',
      drilldownPath,
    };
  }

  const display = opts.currency ? formatCurrency(val, filters.currency, true) : formatNumber(val);
  const deltaPct = filters.comparison === 'none' ? null : computePercentDelta(val, prevVal);
  const absDelta =
    filters.comparison !== 'none' && prevVal !== null && prevVal !== undefined
      ? opts.currency
        ? `${val - prevVal >= 0 ? '+' : ''}${formatCurrency(val - prevVal, filters.currency, true)}`
        : `${val - prevVal >= 0 ? '+' : ''}${formatNumber(val - prevVal)}`
      : null;

  return {
    id,
    label,
    metricSpecId,
    valueDisplay: display,
    numericValue: val,
    percentDelta: deltaPct,
    absoluteDelta: absDelta,
    trendDirection: val - (prevVal ?? val) > 0 ? 'up' : val - (prevVal ?? val) < 0 ? 'down' : 'flat',
    status: 'ready',
    unavailableReason: val === 0 ? 'Verified 0 by backend query' : undefined,
    freshness: 'Verified API',
    drilldownPath,
  };
}

export async function fetchDashboardSnapshot(
  filters: DashboardFilterState,
  role: PlatformRole,
  options?: { baseUrl?: string; fetchImpl?: typeof fetch; signal?: AbortSignal; token?: string | null }
): Promise<DashboardSnapshot> {
  const effectiveBase = (options?.baseUrl ?? API_CONFIG.baseUrl).trim().replace(/\/+$/, '');
  if (!effectiveBase) {
    if (import.meta.env.DEV && ENV_CONFIG.devPreviewDataEnabled) {
      const { buildLocalPreviewDashboardSnapshot } = await import('./localPreviewDataset');
      return buildLocalPreviewDashboardSnapshot(filters, role);
    }
    return buildUnconfiguredSnapshot(filters, role);
  }

  const fetchImpl = options?.fetchImpl ?? fetch;
  const query = buildFilterQuery(filters);
  const eps = API_CONFIG.endpoints;

  const [
    financials,
    orders,
    inventory,
    organizations,
    customers,
    gates,
    settlements,
    activity,
    health,
  ] = await Promise.all([
    queryEndpoint<FinancialsPayload>(effectiveBase, eps.financials.path, query, eps.financials.documentedStatus, fetchImpl, options?.signal, options?.token),
    queryEndpoint<OrdersPayload>(effectiveBase, eps.orders.path, query, eps.orders.documentedStatus, fetchImpl, options?.signal, options?.token),
    queryEndpoint<InventoryPayload>(effectiveBase, eps.inventory.path, query, eps.inventory.documentedStatus, fetchImpl, options?.signal, options?.token),
    queryEndpoint<OrganizationsPayload>(effectiveBase, eps.organizations.path, query, eps.organizations.documentedStatus, fetchImpl, options?.signal, options?.token),
    queryEndpoint<CustomersPayload>(effectiveBase, eps.customers.path, query, eps.customers.documentedStatus, fetchImpl, options?.signal, options?.token),
    queryEndpoint<GatesPayload>(effectiveBase, eps.gates.path, query, eps.gates.documentedStatus, fetchImpl, options?.signal, options?.token),
    queryEndpoint<SettlementsPayload>(effectiveBase, eps.settlements.path, query, eps.settlements.documentedStatus, fetchImpl, options?.signal, options?.token),
    queryEndpoint<ActivityPayload>(effectiveBase, eps.activity.path, query, eps.activity.documentedStatus, fetchImpl, options?.signal, options?.token),
    queryEndpoint<HealthPayload>(effectiveBase, eps.systemHealth.path, query, eps.systemHealth.documentedStatus, fetchImpl, options?.signal, options?.token),
  ]);

  const canSeeMoney = canViewFinancialAmounts(role);
  const finData = financials.state === 'ok' ? financials.data : null;
  const ordData = orders.state === 'ok' ? orders.data : null;
  const invData = inventory.state === 'ok' ? inventory.data : null;
  const orgData = organizations.state === 'ok' ? organizations.data : null;
  const custData = customers.state === 'ok' ? customers.data : null;
  const gateData = gates.state === 'ok' ? gates.data : null;
  const setData = settlements.state === 'ok' ? settlements.data : null;
  const actData = activity.state === 'ok' ? activity.data : null;
  const healthData = health.state === 'ok' ? health.data : null;

  const moneyOrNull = (val: number | null | undefined): string | null => {
    if (!canSeeMoney) return '••••';
    if (val === null || val === undefined || !Number.isFinite(val)) return null;
    return formatCurrency(val, filters.currency);
  };

  const eventRows = invData?.events ?? [];
  const orgRows = orgData?.items ?? [];
  const bookingRows = ordData?.recentBookings ?? [];
  const txnRows = ordData?.recentTransactions ?? [];
  const refundRows = setData?.recentRefunds ?? [];
  const payoutRows = setData?.recentPayouts ?? [];
  const alertRows = actData?.alerts ?? [];

  registerSearchableRecords([
    ...orgRows.map((o) => ({
      id: o.orgRef,
      category: 'Organizations' as const,
      title: o.name,
      identifier: o.orgRef,
      meta: `${o.city}, ${o.country} · ${o.defaultModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}`,
      path: `/organizations/${o.orgRef}`,
    })),
    ...eventRows.map((e) => ({
      id: e.eventRef,
      category: 'Events' as const,
      title: e.eventTitle,
      identifier: e.eventRef,
      meta: `${e.organizerName} · ${e.city}`,
      path: `/events/${e.eventRef}`,
    })),
    ...bookingRows.map((b) => ({
      id: b.bookingRef,
      category: 'Bookings' as const,
      title: `${b.customerMasked} · ${b.eventTitle}`,
      identifier: b.bookingRef,
      meta: `${b.paymentStatus} · ${b.currency}`,
      path: `/bookings/${b.bookingRef}`,
    })),
    ...txnRows.map((t) => ({
      id: t.txnRef,
      category: 'Transactions' as const,
      title: `${t.provider} · ${t.bookingRef}`,
      identifier: t.txnRef,
      meta: `${t.status} · ${t.currency}`,
      path: '/financial-management/transactions',
    })),
    ...refundRows.map((r) => ({
      id: r.refundRef,
      category: 'Refunds' as const,
      title: `${r.customerMasked} · ${r.bookingRef}`,
      identifier: r.refundRef,
      meta: `${r.status} · ${r.currency}`,
      path: '/financial-management/refunds',
    })),
    ...payoutRows.map((p) => ({
      id: p.payoutRef,
      category: 'Payouts' as const,
      title: p.organizerName,
      identifier: p.payoutRef,
      meta: `${p.status} · ${p.currency}`,
      path: '/financial-management/payouts',
    })),
    ...alertRows.map((a) => ({
      id: a.id,
      category: 'Alerts' as const,
      title: a.title,
      identifier: a.relatedEntity,
      meta: `${a.severity.toUpperCase()} · ${a.status}`,
      path: a.destinationPath,
    })),
  ]);

  const paidBookings = bookingRows.filter((b) => b.paymentStatus === 'Verified Paid');
  const verifiedTxns = txnRows.filter((t) => t.status === 'Verified Captured');

  const derivedGmvAgg =
    verifiedTxns.length > 0
      ? aggregateSingleCurrencyAmounts(verifiedTxns, (t) => t.amount, (t) => t.currency, filters.currency)
      : aggregateSingleCurrencyAmounts(paidBookings, (b) => b.bookingValue, (b) => b.currency, filters.currency);

  const effectiveGmv =
    finData?.gmv !== null && finData?.gmv !== undefined
      ? finData.gmv
      : orders.state === 'ok' && !derivedGmvAgg.mixedCurrencies
        ? derivedGmvAgg.amount
        : null;

  const gmvSourceOutcome =
    financials.state === 'ok' && finData?.gmv !== undefined && finData?.gmv !== null
      ? financials
      : orders;

  const derivedPlatformTxns = verifiedTxns.filter(
    (t) => t.collectionModel === 'platform' && t.currency === filters.currency
  );
  const derivedOrganizerTxns = verifiedTxns.filter(
    (t) => t.collectionModel === 'organizer' && t.currency === filters.currency
  );
  const derivedPlatformCash =
    finData?.platformCollectedCash !== null && finData?.platformCollectedCash !== undefined
      ? finData.platformCollectedCash
      : derivedPlatformTxns.length > 0
        ? derivedPlatformTxns.reduce((s, t) => s + t.amount, 0)
        : paidBookings.filter((b) => b.collectionModel === 'platform' && b.currency === filters.currency).reduce((s, b) => s + b.bookingValue, 0);
  const derivedOrganizerVal =
    finData?.organizerCollectedValue !== null && finData?.organizerCollectedValue !== undefined
      ? finData.organizerCollectedValue
      : derivedOrganizerTxns.length > 0
        ? derivedOrganizerTxns.reduce((s, t) => s + t.amount, 0)
        : paidBookings.filter((b) => b.collectionModel === 'organizer' && b.currency === filters.currency).reduce((s, b) => s + b.bookingValue, 0);

  const derivedSeries =
    (finData?.series?.length ?? 0) > 0
      ? (finData?.series ?? [])
      : paidBookings.length > 0 && verifiedTxns.length === 0
        ? bucketFinancialSeries(
            paidBookings,
            'daily',
            (b) => b.timestamp,
            (b) => b.bookingValue,
            (b) => b.collectionModel,
            (b) => b.currency,
            filters.currency,
            (b) => b.ticketQty
          )
        : verifiedTxns.length > 0
          ? bucketFinancialSeries(verifiedTxns, 'daily', (t) => t.timestamp, (t) => t.amount, (t) => t.collectionModel, (t) => t.currency, filters.currency)
          : [];

  const derivedTotalBookings =
    ordData?.totalBookings !== undefined && ordData?.totalBookings !== null
      ? ordData.totalBookings
      : orders.state === 'ok'
        ? paidBookings.length
        : null;

  const derivedTicketsSold =
    invData?.ticketsSold !== undefined && invData?.ticketsSold !== null
      ? invData.ticketsSold
      : inventory.state === 'ok'
        ? eventRows.reduce((s, e) => s + e.sold, 0)
        : null;

  const derivedActiveEvents =
    invData?.activeEventsCount !== undefined && invData?.activeEventsCount !== null
      ? invData.activeEventsCount
      : inventory.state === 'ok'
        ? eventRows.filter((e) => ['Published', 'Upcoming', 'Ongoing'].includes(e.status)).length
        : null;

  const derivedTotalOrgs =
    orgData?.totalOrganizations !== undefined && orgData?.totalOrganizations !== null
      ? orgData.totalOrganizations
      : organizations.state === 'ok'
        ? orgRows.length
        : null;

  const derivedActiveOrgs =
    orgData?.activeOrganizations !== undefined && orgData?.activeOrganizations !== null
      ? orgData.activeOrganizations
      : organizations.state === 'ok'
        ? orgRows.filter((o) => o.eventsCount > 0).length
        : null;

  const derivedCapacity = invData?.totalCapacity ?? eventRows.reduce((s, e) => s + e.capacity, 0);
  const derivedSold = invData?.sold ?? eventRows.reduce((s, e) => s + e.sold, 0);
  const derivedReserved = invData?.reserved ?? eventRows.reduce((s, e) => s + e.reserved, 0);
  const derivedAvailable = invData?.available ?? eventRows.reduce((s, e) => s + e.available, 0);
  const derivedFree = invData?.free ?? eventRows.reduce((s, e) => s + e.free, 0);
  const derivedUtilPct =
    invData?.utilizationPct ??
    (derivedCapacity > 0 ? Number((((derivedSold + derivedReserved) / derivedCapacity) * 100).toFixed(1)) : 0);
  const derivedSellThroughPct =
    invData?.sellThroughPct ??
    (derivedCapacity > 0 ? Number(((derivedSold / derivedCapacity) * 100).toFixed(1)) : 0);
  const derivedSoldOutCount =
    invData?.soldOutEventsCount ?? eventRows.filter((e) => e.available === 0).length;
  const derivedLowInvCount =
    invData?.lowInventoryEventsCount ??
    eventRows.filter((e) => e.available > 0 && e.capacity > 0 && e.available / e.capacity <= 0.15).length;

  const compRefundVal =
    setData?.completedRefunds !== undefined && setData?.completedRefunds !== null
      ? setData.completedRefunds
      : settlements.state === 'ok' && refundRows.length > 0
        ? refundRows.filter((r) => r.status === 'Completed' && r.currency === filters.currency).reduce((s, r) => s + r.amount, 0)
        : null;
  const pendRefundVal =
    setData?.pendingRefunds !== undefined && setData?.pendingRefunds !== null
      ? setData.pendingRefunds
      : settlements.state === 'ok' && refundRows.length > 0
        ? refundRows.filter((r) => r.status === 'Pending Gateway' && r.currency === filters.currency).reduce((s, r) => s + r.amount, 0)
        : null;
  const compPayoutVal =
    setData?.completedPayouts !== undefined && setData?.completedPayouts !== null
      ? setData.completedPayouts
      : settlements.state === 'ok' && payoutRows.length > 0
        ? payoutRows.filter((p) => p.status === 'Completed' && p.currency === filters.currency).reduce((s, p) => s + p.amount, 0)
        : null;
  const pendPayoutVal =
    setData?.pendingPayouts !== undefined && setData?.pendingPayouts !== null
      ? setData.pendingPayouts
      : settlements.state === 'ok' && payoutRows.length > 0
        ? payoutRows.filter((p) => p.status === 'Pending' && p.currency === filters.currency).reduce((s, p) => s + p.amount, 0)
        : null;

  const rulesConfirmed = finData?.rulesConfirmed === true;
  const seriesPoints = derivedSeries;

  return {
    lastUpdated: nowTimeLabel(),
    backendConnected: true,
    filterOptions: {
      organizations: orgRows.map((o) => ({ orgRef: o.orgRef, name: o.name })),
      events: eventRows.map((e) => ({
        eventRef: e.eventRef,
        eventTitle: e.eventTitle,
        organizerName: e.organizerName,
        city: e.city,
        state: e.state,
        country: e.country,
      })),
      countries: [...new Set([...eventRows.map((e) => e.country), ...orgRows.map((o) => o.country)].filter(Boolean))],
      states: [...new Set(eventRows.map((e) => e.state).filter(Boolean))],
      cities: [...new Set([...eventRows.map((e) => e.city), ...orgRows.map((o) => o.city)].filter(Boolean))],
    },
    executiveKpis: [
      makeNumericKpi('gmv', 'Gross Merchandise Value', 'gmv', '/orders', gmvSourceOutcome, effectiveGmv, finData?.previousGmv, filters, { currency: true, masked: !canSeeMoney, unverifiedReason: eps.financials.documentedStatus }),
      makeNumericKpi('platform_revenue', 'Platform Revenue', 'platform_revenue', '/finance', financials, finData?.recognizedPlatformRevenue, finData?.previousPlatformRevenue, filters, { currency: true, masked: !canSeeMoney, pendingRules: !rulesConfirmed }),
      makeNumericKpi('total_bookings', 'Total Bookings', 'total_bookings', '/orders', orders, derivedTotalBookings, ordData?.previousBookings, filters, { unverifiedReason: eps.orders.documentedStatus }),
      makeNumericKpi('tickets_sold', 'Tickets Sold', 'tickets_sold', '/tickets', inventory, derivedTicketsSold, invData?.previousTicketsSold, filters, { unverifiedReason: eps.inventory.documentedStatus }),
      makeNumericKpi('total_organizations', 'Total Organizers', 'total_organizations', '/organizations', organizations, derivedTotalOrgs, orgData?.previousOrganizations, filters, { unverifiedReason: eps.organizations.documentedStatus }),
      makeNumericKpi('active_organizations', 'Active Organizers', 'active_organizations', '/organizations', organizations, derivedActiveOrgs, orgData?.previousActiveOrganizations, filters, { unverifiedReason: eps.organizations.documentedStatus }),
      makeNumericKpi('active_events', 'Active Events', 'active_events', '/events', inventory, derivedActiveEvents, invData?.previousActiveEventsCount, filters, { unverifiedReason: eps.inventory.documentedStatus }),
      makeNumericKpi('total_customers', 'Total Customers', 'total_customers', '/customers', customers, custData?.totalCustomers, custData?.previousCustomers, filters, { unverifiedReason: eps.customers.documentedStatus }),
      makeNumericKpi('active_customers', 'Active Customers', 'active_customers', '/customers', customers, custData?.activeCustomers, custData?.previousActiveCustomers, filters, { unverifiedReason: eps.customers.documentedStatus }),
      makeNumericKpi('todays_checkins', "Today's Check-ins", 'todays_checkins', '/gates', gates, gateData?.todayCheckIns, gateData?.previousTodayCheckIns, filters, { unverifiedReason: eps.gates.documentedStatus }),
    ],
    financialSeriesState:
      financials.state === 'error' && orders.state === 'error'
        ? { status: 'error', points: [], errorMessage: financials.state === 'error' ? financials.message : orders.message }
        : financials.state === 'unavailable' && seriesPoints.length === 0
          ? { status: 'unavailable', points: [], reason: financials.reason }
          : seriesPoints.length === 0
            ? { status: 'empty', points: [], reason: 'No chart data available for this period.' }
            : { status: 'ready', points: seriesPoints },
    hybridComparison:
      financials.state === 'error' && orders.state === 'error'
        ? {
            status: 'error',
            errorMessage: financials.state === 'error' ? financials.message : orders.message,
            platformCollectionCount: 0,
            platformCollectedCash: 0,
            organizerCollectionCount: 0,
            organizerCollectedValue: 0,
            eventOverrideCount: 0,
          }
        : financials.state === 'unavailable' && verifiedTxns.length === 0 && paidBookings.length === 0
          ? {
              status: 'unavailable',
              reason: financials.reason,
              platformCollectionCount: 0,
              platformCollectedCash: 0,
              organizerCollectionCount: 0,
              organizerCollectedValue: 0,
              eventOverrideCount: 0,
            }
          : {
              status: 'ready',
              platformCollectionCount:
                finData?.platformCollectionCount ??
                (derivedPlatformTxns.length || paidBookings.filter((b) => b.collectionModel === 'platform').length),
              platformCollectedCash: derivedPlatformCash,
              organizerCollectionCount:
                finData?.organizerCollectionCount ??
                (derivedOrganizerTxns.length || paidBookings.filter((b) => b.collectionModel === 'organizer').length),
              organizerCollectedValue: derivedOrganizerVal,
              eventOverrideCount:
                finData?.eventOverrideCount ??
                eventRows.filter((e) => e.configSource === 'event_override').length,
            },
    financialPosition: {
      status:
        financials.state === 'error' && settlements.state === 'error'
          ? 'error'
          : financials.state === 'unavailable' && settlements.state === 'unavailable' && orders.state === 'unavailable'
            ? 'unavailable'
            : 'ready',
      errorMessage: financials.state === 'error' ? financials.message : settlements.state === 'error' ? settlements.message : undefined,
      recognizedPlatformRevenue: rulesConfirmed ? moneyOrNull(finData?.recognizedPlatformRevenue) : null,
      commissionAssessed: rulesConfirmed ? moneyOrNull(finData?.commissionAssessed) : null,
      commissionCollected: rulesConfirmed ? moneyOrNull(finData?.commissionCollected) : null,
      commissionReceivable: rulesConfirmed ? moneyOrNull(finData?.commissionReceivable) : null,
      organizerNetPayable: moneyOrNull(finData?.organizerNetPayable),
      outstandingSettlement: moneyOrNull(finData?.outstandingSettlement),
      completedRefunds: moneyOrNull(compRefundVal),
      pendingRefunds: moneyOrNull(pendRefundVal),
      completedPayouts: moneyOrNull(compPayoutVal),
      pendingPayouts: moneyOrNull(pendPayoutVal),
      gatewayCharges: moneyOrNull(finData?.gatewayCharges),
      taxesCollected: rulesConfirmed ? moneyOrNull(finData?.taxesCollected) : null,
      discounts: moneyOrNull(finData?.discounts),
      averageOrderValue:
        finData?.averageOrderValue !== undefined
          ? moneyOrNull(finData.averageOrderValue)
          : paidBookings.length > 0 && !derivedGmvAgg.mixedCurrencies && derivedGmvAgg.amount !== null
            ? moneyOrNull(Number((derivedGmvAgg.amount / paidBookings.length).toFixed(2)))
            : null,
      paymentSuccessRate:
        finData?.paymentSuccessRatePct !== null && finData?.paymentSuccessRatePct !== undefined
          ? `${finData.paymentSuccessRatePct}%`
          : null,
    },
    bookingStats:
      orders.state === 'error'
        ? {
            status: 'error',
            errorMessage: orders.message,
            attempts: 0,
            confirmed: 0,
            pending: 0,
            failed: 0,
            cancelled: 0,
            refunded: 0,
            partialRefunds: 0,
            conversionRate: null,
            abandonmentRate: null,
            ticketsPerBooking: null,
            distribution: [],
          }
        : orders.state === 'unavailable'
          ? {
              status: 'unavailable',
              reason: orders.reason,
              attempts: 0,
              confirmed: 0,
              pending: 0,
              failed: 0,
              cancelled: 0,
              refunded: 0,
              partialRefunds: 0,
              conversionRate: null,
              abandonmentRate: null,
              ticketsPerBooking: null,
              distribution: [],
            }
          : (ordData?.distribution?.length ?? 0) === 0 && (ordData?.attempts ?? 0) === 0
            ? {
                status: 'empty',
                reason: 'No bookings recorded for the selected filters.',
                attempts: 0,
                confirmed: 0,
                pending: 0,
                failed: 0,
                cancelled: 0,
                refunded: 0,
                partialRefunds: 0,
                conversionRate: null,
                abandonmentRate: null,
                ticketsPerBooking: null,
                distribution: [],
              }
            : {
                status: 'ready',
                attempts: ordData?.attempts ?? 0,
                confirmed: ordData?.confirmed ?? 0,
                pending: ordData?.pending ?? 0,
                failed: ordData?.failed ?? 0,
                cancelled: ordData?.cancelled ?? 0,
                refunded: ordData?.refunded ?? 0,
                partialRefunds: ordData?.partialRefunds ?? 0,
                conversionRate: ordData?.conversionRatePct !== null && ordData?.conversionRatePct !== undefined ? `${ordData.conversionRatePct}%` : null,
                abandonmentRate: ordData?.abandonmentRatePct !== null && ordData?.abandonmentRatePct !== undefined ? `${ordData.abandonmentRatePct}%` : null,
                ticketsPerBooking: ordData?.ticketsPerBooking !== null && ordData?.ticketsPerBooking !== undefined ? String(ordData.ticketsPerBooking) : null,
                distribution: ordData?.distribution ?? [],
              },
    inventorySummary:
      inventory.state === 'error'
        ? {
            status: 'error',
            errorMessage: inventory.message,
            totalCapacity: 0,
            sold: 0,
            available: 0,
            reserved: 0,
            free: 0,
            utilizationPct: 0,
            sellThroughPct: 0,
            soldOutEventsCount: 0,
            lowInventoryEventsCount: 0,
            negativeInventoryCount: 0,
            events: [],
          }
        : inventory.state === 'unavailable'
          ? {
              status: 'unavailable',
              reason: inventory.reason,
              totalCapacity: 0,
              sold: 0,
              available: 0,
              reserved: 0,
              free: 0,
              utilizationPct: 0,
              sellThroughPct: 0,
              soldOutEventsCount: 0,
              lowInventoryEventsCount: 0,
              negativeInventoryCount: 0,
              events: [],
            }
          : eventRows.length === 0
            ? {
                status: 'empty',
                reason: 'No events or ticket inventory records match active filters.',
                totalCapacity: invData?.totalCapacity ?? 0,
                sold: invData?.sold ?? 0,
                available: invData?.available ?? 0,
                reserved: invData?.reserved ?? 0,
                free: invData?.free ?? 0,
                utilizationPct: invData?.utilizationPct ?? 0,
                sellThroughPct: invData?.sellThroughPct ?? 0,
                soldOutEventsCount: invData?.soldOutEventsCount ?? 0,
                lowInventoryEventsCount: invData?.lowInventoryEventsCount ?? 0,
                negativeInventoryCount: 0,
                events: [],
              }
            : {
                status: 'ready',
                totalCapacity: derivedCapacity,
                sold: derivedSold,
                available: derivedAvailable,
                reserved: derivedReserved,
                free: derivedFree,
                utilizationPct: derivedUtilPct,
                sellThroughPct: derivedSellThroughPct,
                soldOutEventsCount: derivedSoldOutCount,
                lowInventoryEventsCount: derivedLowInvCount,
                negativeInventoryCount: eventRows.filter((e) => e.available < 0).length,
                events: eventRows,
              },
    topOrganizations:
      organizations.state === 'error'
        ? { status: 'error', rows: [], errorMessage: organizations.message }
        : organizations.state === 'unavailable'
          ? { status: 'unavailable', rows: [], reason: organizations.reason }
          : orgRows.length === 0
            ? { status: 'empty', rows: [], reason: 'No organizations to display.' }
            : { status: 'ready', rows: orgRows },
    customerInsights:
      customers.state === 'error'
        ? {
            status: 'error',
            errorMessage: customers.message,
            totalCustomers: 0,
            newCustomers: 0,
            firstTimeBuyers: 0,
            returningBuyers: 0,
            repeatRatePct: null,
            ltvStatus: 'BUSINESS_DECISION_REQUIRED',
            activeRuleStatus: 'BUSINESS_DECISION_REQUIRED',
            topCities: [],
          }
        : customers.state === 'unavailable'
          ? {
              status: 'unavailable',
              reason: customers.reason,
              totalCustomers: 0,
              newCustomers: 0,
              firstTimeBuyers: 0,
              returningBuyers: 0,
              repeatRatePct: null,
              ltvStatus: 'BUSINESS_DECISION_REQUIRED',
              activeRuleStatus: 'BUSINESS_DECISION_REQUIRED',
              topCities: [],
            }
          : (custData?.totalCustomers ?? 0) === 0 && (custData?.topCities?.length ?? 0) === 0
            ? {
                status: 'empty',
                reason: 'No customer records found for this period.',
                totalCustomers: 0,
                newCustomers: 0,
                firstTimeBuyers: 0,
                returningBuyers: 0,
                repeatRatePct: null,
                ltvStatus: 'BUSINESS_DECISION_REQUIRED',
                activeRuleStatus: 'BUSINESS_DECISION_REQUIRED',
                topCities: [],
              }
            : {
                status: 'ready',
                totalCustomers: custData?.totalCustomers ?? 0,
                newCustomers: custData?.newCustomers ?? 0,
                firstTimeBuyers: custData?.firstTimeBuyers ?? 0,
                returningBuyers: custData?.returningBuyers ?? 0,
                repeatRatePct: custData?.repeatRatePct ?? null,
                ltvStatus: 'BUSINESS_DECISION_REQUIRED',
                activeRuleStatus: 'BUSINESS_DECISION_REQUIRED',
                topCities: custData?.topCities ?? [],
              },
    gateOperations:
      gates.state === 'error'
        ? {
            status: 'error',
            errorMessage: gates.message,
            todayCheckIns: 0,
            totalCheckIns: 0,
            checkInRatePct: null,
            remainingEligible: 0,
            scanOutcomes: { valid: 0, usedDuplicate: 0, invalid: 0, wrongEvent: 0, expired: 0 },
          }
        : gates.state === 'unavailable'
          ? {
              status: 'unavailable',
              reason: gates.reason,
              todayCheckIns: 0,
              totalCheckIns: 0,
              checkInRatePct: null,
              remainingEligible: 0,
              scanOutcomes: { valid: 0, usedDuplicate: 0, invalid: 0, wrongEvent: 0, expired: 0 },
            }
          : {
              status: 'ready',
              todayCheckIns: gateData?.todayCheckIns ?? 0,
              totalCheckIns: gateData?.totalCheckIns ?? 0,
              checkInRatePct: gateData?.checkInRatePct ?? null,
              remainingEligible: gateData?.remainingEligible ?? 0,
              scanOutcomes: gateData?.scanOutcomes ?? { valid: 0, usedDuplicate: 0, invalid: 0, wrongEvent: 0, expired: 0 },
            },
    tables: {
      recentBookings:
        orders.state === 'error'
          ? { status: 'error', rows: [], errorMessage: orders.message }
          : orders.state === 'unavailable'
            ? { status: 'unavailable', rows: [], reason: orders.reason }
            : (ordData?.recentBookings?.length ?? 0) === 0
              ? { status: 'empty', rows: [], reason: 'No bookings found.' }
              : { status: 'ready', rows: ordData?.recentBookings ?? [] },
      recentTransactions:
        orders.state === 'error'
          ? { status: 'error', rows: [], errorMessage: orders.message }
          : orders.state === 'unavailable'
            ? { status: 'unavailable', rows: [], reason: orders.reason }
            : (ordData?.recentTransactions?.length ?? 0) === 0
              ? { status: 'empty', rows: [], reason: 'No transactions available.' }
              : { status: 'ready', rows: ordData?.recentTransactions ?? [] },
      recentRefunds:
        settlements.state === 'error'
          ? { status: 'error', rows: [], errorMessage: settlements.message }
          : settlements.state === 'unavailable'
            ? { status: 'unavailable', rows: [], reason: settlements.reason }
            : (setData?.recentRefunds?.length ?? 0) === 0
              ? { status: 'empty', rows: [], reason: 'No refund records.' }
              : { status: 'ready', rows: setData?.recentRefunds ?? [] },
      recentPayouts:
        settlements.state === 'error'
          ? { status: 'error', rows: [], errorMessage: settlements.message }
          : settlements.state === 'unavailable'
            ? { status: 'unavailable', rows: [], reason: settlements.reason }
            : (setData?.recentPayouts?.length ?? 0) === 0
              ? { status: 'empty', rows: [], reason: 'No payout records.' }
              : { status: 'ready', rows: setData?.recentPayouts ?? [] },
    },
    recentActivity:
      activity.state === 'error'
        ? { status: 'error', rows: [], errorMessage: activity.message }
        : activity.state === 'unavailable'
          ? { status: 'unavailable', rows: [], reason: activity.reason }
          : (actData?.recentActivity?.length ?? 0) === 0
            ? { status: 'empty', rows: [], reason: 'No activity recorded.' }
            : { status: 'ready', rows: actData?.recentActivity ?? [] },
    alerts:
      activity.state === 'error'
        ? { status: 'error', rows: [], errorMessage: activity.message }
        : activity.state === 'unavailable'
          ? { status: 'unavailable', rows: [], reason: activity.reason }
          : (actData?.alerts?.length ?? 0) === 0
            ? { status: 'empty', rows: [], reason: 'No active exceptions detected.' }
            : { status: 'ready', rows: actData?.alerts ?? [] },
    systemHealth:
      health.state === 'error'
        ? { status: 'error', monitored: false, message: 'Health telemetry request failed.', errorMessage: health.message }
        : health.state === 'unavailable'
          ? { status: 'unavailable', monitored: false, message: health.reason }
          : { status: 'ready', monitored: Boolean(healthData?.monitored), message: healthData?.message ?? 'Telemetry active.' },
  };
}
