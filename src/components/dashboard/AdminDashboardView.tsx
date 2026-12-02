import { useMemo, useState } from 'react'
import * as SelectPrimitive from '@radix-ui/react-select'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Layers,
  Receipt,
  RefreshCw,
  ShieldCheck,
  TicketCheck,
  Users,
} from 'lucide-react'
import { TicketSalesChart } from '@/components/dashboard/TicketSalesChart'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppSession } from '@/context/AppSessionContext'
import { buildDevDemoDailySales } from '@/data/devDemoData'
import {
  aggregateSalesSeries,
  buildOperationalAlerts,
  buildRecentActivity,
  buildSalesSeriesFromOrders,
  computeAdminKpis,
  computeEventSalesBreakdown,
  filterDailySeriesByRange,
  getDateRangeLabel,
  type AggregationGrain,
  type DateRangeKey,
} from '@/lib/adminDashboardMetrics'
import { cn, formatCurrencyINR, formatNumber } from '@/lib/utils'

type DashboardTabKey = 'overview' | 'events' | 'sales' | 'operations'
type HelpTopic = 'documentation' | 'support' | 'status' | null

const ACTIVITY_DOT_CLASSES: Record<string, string> = {
  order: 'bg-[#A8C000]',
  issuance: 'bg-[#556600]',
  checkin: 'bg-[#15803D]',
  refund: 'bg-[#DC2626]',
  allocation: 'bg-[#B45309]',
}

function formatShortActivityTime(iso: string): string {
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return ''
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt)
}

export function AdminDashboardView() {
  const {
    currentUser,
    organization,
    backendConfigured,
    isDemoMode,
    setDemoMode,
    isOnline,
    events,
    zones,
    orders,
    tickets,
    allocations,
    teamMembers,
    scanHistory,
    metrics,
    dashboardStatus,
    dashboardError,
    retryFetch,
  } = useAppSession()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<DashboardTabKey>('overview')
  const [dateRange, setDateRange] = useState<DateRangeKey>('30d')
  const [grain, setGrain] = useState<AggregationGrain>('daily')
  const [chartMetric, setChartMetric] = useState<'tickets' | 'revenue'>('tickets')
  const [helpTopic, setHelpTopic] = useState<HelpTopic>(null)

  const now = useMemo(() => new Date(), [])

  // Use real timestamped orders when available; only in isolated dev demo mode
  // fall back to normalized demo daily distribution when sample orders cover < 25% of demo sales.
  const dailySeries = useMemo(() => {
    const orderSeries = buildSalesSeriesFromOrders(orders, dateRange, now)
    const orderTicketsTotal = orderSeries.reduce((s, p) => s + p.ticketsSold, 0)
    const eventsTicketsTotal = events.reduce((s, e) => s + e.ticketsSold, 0)

    if (
      !backendConfigured &&
      isDemoMode &&
      eventsTicketsTotal > 0 &&
      orderTicketsTotal < eventsTicketsTotal * 0.25
    ) {
      const fullDemoSeries = buildDevDemoDailySales(events, now)
      return filterDailySeriesByRange(fullDemoSeries, dateRange, now)
    }

    return orderSeries
  }, [orders, events, dateRange, backendConfigured, isDemoMode, now])

  const aggregatedPoints = useMemo(
    () => aggregateSalesSeries(dailySeries, grain),
    [dailySeries, grain]
  )

  const kpis = useMemo(
    () =>
      computeAdminKpis({
        events,
        zones,
        orders,
        tickets,
        allocations,
        teamMembers,
        scanHistory,
        dailySeries,
        range: dateRange,
        fallbackCheckIns: !backendConfigured && isDemoMode ? (metrics?.todaysCheckIns ?? 0) : 0,
        now,
      }),
    [
      events,
      zones,
      orders,
      tickets,
      allocations,
      teamMembers,
      scanHistory,
      dailySeries,
      dateRange,
      backendConfigured,
      isDemoMode,
      metrics?.todaysCheckIns,
      now,
    ]
  )

  const eventBreakdown = useMemo(
    () => computeEventSalesBreakdown(events, zones, now),
    [events, zones, now]
  )

  const operationalAlerts = useMemo(
    () => buildOperationalAlerts({ events, zones, orders, now }),
    [events, zones, orders, now]
  )

  const recentActivity = useMemo(
    () => buildRecentActivity({ orders, tickets, allocations, scanHistory }),
    [orders, tickets, allocations, scanHistory]
  )

  if (!currentUser) return null

  const isLoading = dashboardStatus === 'loading'
  const isError = dashboardStatus === 'error'
  const showDemoBadge = isDemoMode && !backendConfigured
  const greetingName = currentUser.name?.trim() || 'Admin'
  const effectiveChartMetric = activeTab === 'sales' ? 'revenue' : chartMetric
  const rangeLabel = getDateRangeLabel(dateRange)

  const publishedEventsWithStaff = eventBreakdown.filter(
    (e) => e.status === 'PUBLISHED' && e.assignedStaffCount > 0
  ).length

  const summaryColumns = (() => {
    switch (activeTab) {
      case 'events':
        return [
          {
            label: 'Published events',
            value: formatNumber(kpis.publishedEventsCount),
            hint: `of ${formatNumber(kpis.totalEventsCount)} total events`,
            tone: 'neutral' as const,
          },
          {
            label: 'Published capacity',
            value: formatNumber(kpis.totalCapacity),
            hint: 'Across configured zones',
            tone: 'neutral' as const,
          },
          {
            label: 'Remaining seats',
            value: formatNumber(kpis.remainingSeats),
            hint: kpis.remainingSeats < 0 ? 'Negative anomaly detected' : 'Available for booking',
            tone: kpis.remainingSeats < 0 ? ('danger' as const) : ('olive' as const),
          },
        ]
      case 'sales':
        return [
          {
            label: 'Gross revenue',
            value: events.length > 0 ? formatCurrencyINR(kpis.grossRevenue) : '—',
            hint: kpis.isRangeScoped ? rangeLabel : 'Gross event sales',
            tone: kpis.grossRevenue > 0 ? ('olive' as const) : ('neutral' as const),
          },
          {
            label: 'Paid orders',
            value: formatNumber(kpis.paidOrdersCount),
            hint: `${formatNumber(kpis.pendingOrdersCount)} pending verification`,
            tone: 'neutral' as const,
          },
          {
            label: 'Refunded / cancelled',
            value: formatNumber(kpis.refundedOrdersCount),
            hint:
              kpis.refundedAmount > 0
                ? `${formatCurrencyINR(kpis.refundedAmount)} refunded`
                : 'No refunds in range',
            tone: kpis.refundedOrdersCount > 0 ? ('warning' as const) : ('neutral' as const),
          },
        ]
      case 'operations':
        return [
          {
            label: 'Check-in rate',
            value:
              kpis.validIssuedTickets > 0 ? `${kpis.checkInRatePct.toFixed(1)}%` : '0.0%',
            hint:
              backendConfigured && scanHistory.length === 0 && kpis.validIssuedTickets > 0
                ? 'Pending live scan feed'
                : `${formatNumber(kpis.checkedInCount)} of ${formatNumber(kpis.validIssuedTickets)}`,
            tone: kpis.checkedInCount > 0 ? ('olive' as const) : ('neutral' as const),
          },
          {
            label: 'Gate staff assigned',
            value: formatNumber(kpis.assignedGateStaffCount),
            hint: `${publishedEventsWithStaff} of ${kpis.publishedEventsCount} published covered`,
            tone: 'neutral' as const,
          },
          {
            label: 'Free tickets active',
            value: formatNumber(kpis.activeFreeTicketsCount),
            hint: 'Complimentary allocations',
            tone: 'neutral' as const,
          },
        ]
      case 'overview':
      default:
        return [
          {
            label: 'Revenue',
            value: events.length > 0 || kpis.grossRevenue > 0 ? formatCurrencyINR(kpis.grossRevenue) : '—',
            hint: kpis.grossRevenue > 0 ? '↑ Sales performance' : 'No sales recorded',
            tone: kpis.grossRevenue > 0 ? ('olive' as const) : ('neutral' as const),
          },
          {
            label: 'Tickets sold',
            value: events.length > 0 || kpis.ticketsSold > 0 ? formatNumber(kpis.ticketsSold) : '—',
            hint: 'Paid & issued',
            tone: 'neutral' as const,
          },
          {
            label: 'Check-in rate',
            value:
              kpis.validIssuedTickets > 0 ? `${kpis.checkInRatePct.toFixed(1)}%` : '—',
            hint:
              backendConfigured && scanHistory.length === 0 && kpis.validIssuedTickets > 0
                ? 'Pending live scan feed'
                : kpis.validIssuedTickets > 0
                  ? `${formatNumber(kpis.checkedInCount)} of ${formatNumber(kpis.validIssuedTickets)}`
                  : 'No issued passes',
            tone: 'neutral' as const,
          },
        ]
    }
  })()

  return (
    <TooltipProvider>
      <div className="flex w-full flex-col gap-6">
        {/* 1. Greeting Header Row (Beehiv structure, Ticketwale Admin action) */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="tw-heading text-[24px] leading-tight text-tw-ink sm:text-[28px]">
                Good morning, {greetingName}
              </h1>
              {showDemoBadge && (
                <Badge variant="preview" title="Isolated development demo dataset">
                  Demo Data
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-tw-ink-muted">
              Here&apos;s how your event operations are performing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!backendConfigured && import.meta.env.DEV && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setDemoMode(!isDemoMode)}
                className="text-xs"
              >
                {isDemoMode ? 'Hide Demo Data' : 'Load Demo Data'}
              </Button>
            )}
            <Button
              type="button"
              variant="default"
              size="default"
              onClick={() => navigate('/events')}
            >
              View Events
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* 2. Horizontal Tabs + Date-Range Filter Row */}
        <div className="flex flex-col gap-3 border-b border-tw-border sm:flex-row sm:items-center sm:justify-between">
          <TabsPrimitive.Root
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as DashboardTabKey)}
            className="w-full sm:w-auto"
          >
            <TabsPrimitive.List className="flex w-full items-center gap-1 overflow-x-auto sm:w-auto">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'events', label: 'Events' },
                  { id: 'sales', label: 'Sales' },
                  { id: 'operations', label: 'Operations' },
                ] as const
              ).map((tab) => (
                <TabsPrimitive.Trigger
                  key={tab.id}
                  value={tab.id}
                  className="relative inline-flex min-h-[42px] shrink-0 items-center justify-center whitespace-nowrap px-3.5 py-2 text-sm font-medium text-tw-ink-muted transition-colors hover:text-tw-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal rounded-t-lg data-[state=active]:font-semibold data-[state=active]:text-tw-ink after:absolute after:bottom-0 after:left-2 after:right-2 after:h-[2px] after:rounded-full after:bg-transparent data-[state=active]:after:bg-[#141715]"
                >
                  {tab.label}
                </TabsPrimitive.Trigger>
              ))}
            </TabsPrimitive.List>
          </TabsPrimitive.Root>

          <div className="flex items-center justify-between gap-2 pb-2 sm:justify-end sm:pb-1.5">
            <SelectPrimitive.Root
              value={dateRange}
              onValueChange={(v) => setDateRange(v as DateRangeKey)}
            >
              <SelectPrimitive.Trigger
                aria-label="Select date range"
                className="inline-flex h-9 items-center justify-between gap-2 rounded-xl border border-tw-border bg-white px-3 text-xs font-semibold text-tw-ink shadow-[0_1px_2px_rgba(17,24,28,0.03)] transition-colors hover:border-tw-border-strong hover:bg-tw-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-tw-ink-muted" />
                  <SelectPrimitive.Value />
                </span>
                <SelectPrimitive.Icon>
                  <ChevronDown className="h-3.5 w-3.5 text-tw-ink-muted" />
                </SelectPrimitive.Icon>
              </SelectPrimitive.Trigger>
              <SelectPrimitive.Portal>
                <SelectPrimitive.Content
                  position="popper"
                  align="end"
                  sideOffset={4}
                  className="z-50 min-w-[160px] overflow-hidden rounded-xl border border-tw-border bg-white p-1 shadow-lg"
                >
                  <SelectPrimitive.Viewport>
                    {(
                      [
                        { value: '7d', label: 'Last 7 days' },
                        { value: '30d', label: 'Last 30 days' },
                        { value: '90d', label: 'Last 90 days' },
                        { value: 'all', label: 'All time' },
                      ] as const
                    ).map((opt) => (
                      <SelectPrimitive.Item
                        key={opt.value}
                        value={opt.value}
                        className="relative flex cursor-pointer select-none items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-tw-ink outline-none data-[highlighted]:bg-tw-canvas data-[state=checked]:font-semibold"
                      >
                        <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                        <SelectPrimitive.ItemIndicator>
                          <Check className="h-3.5 w-3.5 text-[#556600]" />
                        </SelectPrimitive.ItemIndicator>
                      </SelectPrimitive.Item>
                    ))}
                  </SelectPrimitive.Viewport>
                </SelectPrimitive.Content>
              </SelectPrimitive.Portal>
            </SelectPrimitive.Root>
          </div>
        </div>

        {/* Error banner with retry */}
        {isError && (
          <StateBanner
            tone="error"
            title="Unable to load Admin workspace data"
            description={
              dashboardError ?? 'An API error occurred while fetching events and operations data.'
            }
            action={
              <Button variant="secondary" size="sm" onClick={() => void retryFetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            }
          />
        )}

        {/* 3. Main Two-Column Reference Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-6">
              <Card className="h-[158px] animate-pulse bg-white" />
              <Card className="h-[320px] animate-pulse bg-white" />
              <Card className="h-[220px] animate-pulse bg-white" />
            </div>
            <div className="space-y-5">
              <Card className="h-[230px] animate-pulse bg-white" />
              <Card className="h-[180px] animate-pulse bg-white" />
              <Card className="h-[180px] animate-pulse bg-white" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
            {/* LEFT ANALYTICAL COLUMN */}
            <div className="min-w-0 space-y-6">
              {/* 3A. Three-Column Performance Summary Strip */}
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-5 py-4">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-semibold text-tw-ink">Performance summary</h2>
                    <Tooltip delayDuration={100}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label="Metric definitions"
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-tw-ink-muted hover:bg-tw-subtle hover:text-tw-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs text-[11px] leading-relaxed">
                        Revenue reflects gross ticket sales. Tickets sold counts paid &amp; issued
                        passes. Check-in rate equals verified scans divided by valid issued passes.
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <span className="text-xs font-medium text-tw-ink-muted">
                    {activeTab === 'events'
                      ? 'Active & draft portfolio'
                      : kpis.isRangeScoped
                        ? rangeLabel
                        : 'Event totals'}
                  </span>
                </div>

                <div className="grid grid-cols-1 divide-y divide-tw-border border-t border-tw-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  {summaryColumns.map((col) => (
                    <div key={col.label} className="px-5 py-4">
                      <p className="text-xs font-medium text-tw-ink-muted">{col.label}</p>
                      <p className="mt-1.5 tw-tabular text-2xl font-bold tracking-tight text-tw-ink sm:text-[28px]">
                        {col.value}
                      </p>
                      <p
                        className={cn(
                          'mt-1 text-xs font-medium',
                          col.tone === 'olive' && 'text-[#556600]',
                          col.tone === 'warning' && 'text-amber-700',
                          col.tone === 'danger' && 'text-red-700',
                          col.tone === 'neutral' && 'text-tw-ink-muted'
                        )}
                      >
                        {col.hint}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              {/* 3B. Primary Analytical Section (Main Chart or Tab Lens) */}
              {activeTab === 'events' ? (
                <Card>
                  <CardContent className="p-5 space-y-5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-sm font-semibold text-tw-ink">
                          Event capacity &amp; sell-through
                        </h2>
                        <p className="mt-0.5 text-xs text-tw-ink-muted">
                          Sold versus remaining capacity across configured event zones
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate('/events')}
                      >
                        Manage events
                      </Button>
                    </div>

                    {eventBreakdown.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-tw-border bg-tw-canvas/60 py-10 text-center text-xs text-tw-ink-muted">
                        No events available in this workspace yet.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {eventBreakdown.map((evt) => {
                          const soldPct =
                            evt.totalCapacity > 0
                              ? Math.min(100, (evt.ticketsSold / evt.totalCapacity) * 100)
                              : 0
                          return (
                            <div
                              key={evt.id}
                              className="rounded-xl border border-tw-border bg-tw-canvas/40 p-4 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/events/${evt.id}`)}
                                    className="truncate text-sm font-semibold text-tw-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal rounded"
                                  >
                                    {evt.name}
                                  </button>
                                  <Badge
                                    variant={evt.status === 'PUBLISHED' ? 'published' : 'draft'}
                                  >
                                    {evt.status}
                                  </Badge>
                                  {evt.hasNegativeAvailability && (
                                    <Badge variant="danger">Negative Avail</Badge>
                                  )}
                                </div>
                                <span className="tw-tabular text-xs font-semibold text-tw-ink">
                                  {formatNumber(evt.ticketsSold)} /{' '}
                                  {formatNumber(evt.totalCapacity)} ({evt.sellThroughPct.toFixed(1)}
                                  %)
                                </span>
                              </div>

                              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2E5DE]">
                                <div
                                  className={cn(
                                    'h-full rounded-full transition-all duration-300',
                                    evt.hasNegativeAvailability ? 'bg-red-600' : 'bg-[#A8C000]'
                                  )}
                                  style={{ width: `${soldPct}%` }}
                                />
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-tw-ink-muted">
                                <span>
                                  {evt.city} · {evt.zonesCount}{' '}
                                  {evt.zonesCount === 1 ? 'zone' : 'zones'} ·{' '}
                                  {evt.bookingStarted ? 'Booking active' : 'Booking scheduled'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => navigate(`/events/${evt.id}/zones`)}
                                  className="font-semibold text-[#556600] hover:underline"
                                >
                                  Inspect zones →
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : activeTab === 'operations' ? (
                <Card>
                  <CardContent className="p-5 space-y-5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="text-sm font-semibold text-tw-ink">
                          Gate &amp; inventory readiness
                        </h2>
                        <p className="mt-0.5 text-xs text-tw-ink-muted">
                          Staff coverage, zones configured, and complimentary pass holds per event
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate('/team')}
                        >
                          Manage team
                        </Button>
                      </div>
                    </div>

                    {eventBreakdown.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-tw-border bg-tw-canvas/60 py-10 text-center text-xs text-tw-ink-muted">
                        No operational events available to inspect.
                      </div>
                    ) : (
                      <div className="divide-y divide-tw-border rounded-xl border border-tw-border">
                        {eventBreakdown.map((evt) => {
                          const evtAllocs = allocations.filter(
                            (a) => a.eventId === evt.id && a.status === 'ACTIVE'
                          )
                          const freeQty = evtAllocs.reduce(
                            (s, a) => s + Math.max(0, a.quantity - a.returnedQuantity),
                            0
                          )
                          return (
                            <div
                              key={evt.id}
                              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/events/${evt.id}`)}
                                    className="truncate text-sm font-semibold text-tw-ink hover:underline"
                                  >
                                    {evt.name}
                                  </button>
                                  <Badge
                                    variant={evt.status === 'PUBLISHED' ? 'published' : 'draft'}
                                  >
                                    {evt.status}
                                  </Badge>
                                </div>
                                <p className="text-xs text-tw-ink-muted tw-tabular">
                                  {evt.zonesCount} {evt.zonesCount === 1 ? 'zone' : 'zones'} ·{' '}
                                  {evt.assignedStaffCount} gate staff assigned ·{' '}
                                  {formatNumber(freeQty)} active free passes
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => navigate(`/events/${evt.id}`)}
                                >
                                  Staff &amp; details
                                </Button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-5 space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h2 className="text-sm font-semibold text-tw-ink">
                          {activeTab === 'sales'
                            ? 'Revenue & sales performance'
                            : 'Ticket sales performance'}
                        </h2>
                        <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                          <span className="tw-tabular text-[30px] font-bold tracking-tight text-tw-ink leading-none">
                            {effectiveChartMetric === 'revenue'
                              ? events.length > 0 || kpis.grossRevenue > 0
                                ? formatCurrencyINR(kpis.grossRevenue)
                                : '—'
                              : events.length > 0 || kpis.ticketsSold > 0
                                ? formatNumber(kpis.ticketsSold)
                                : '—'}
                          </span>
                          <span className="text-xs font-medium text-tw-ink-muted">
                            {effectiveChartMetric === 'revenue' ? 'Gross revenue' : 'Tickets sold'} ·{' '}
                            {rangeLabel}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {activeTab === 'overview' && (
                          <div
                            role="group"
                            aria-label="Chart metric"
                            className="inline-flex rounded-xl border border-tw-border bg-tw-canvas p-0.5"
                          >
                            {(
                              [
                                { id: 'tickets', label: 'Tickets' },
                                { id: 'revenue', label: 'Revenue' },
                              ] as const
                            ).map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setChartMetric(m.id)}
                                aria-pressed={chartMetric === m.id}
                                className={cn(
                                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                                  chartMetric === m.id
                                    ? 'bg-white text-tw-ink shadow-2xs'
                                    : 'text-tw-ink-muted hover:text-tw-ink'
                                )}
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>
                        )}

                        <div
                          role="group"
                          aria-label="Aggregation interval"
                          className="inline-flex rounded-xl border border-tw-border bg-tw-canvas p-0.5"
                        >
                          {(
                            [
                              { id: 'daily', label: 'Daily' },
                              { id: 'weekly', label: 'Weekly' },
                              { id: 'monthly', label: 'Monthly' },
                            ] as const
                          ).map((g) => (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => setGrain(g.id)}
                              aria-pressed={grain === g.id}
                              className={cn(
                                'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                                grain === g.id
                                  ? 'bg-[#141715] text-white'
                                  : 'text-tw-ink-muted hover:text-tw-ink'
                              )}
                            >
                              {g.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <TicketSalesChart
                      points={aggregatedPoints}
                      metricMode={effectiveChartMetric}
                      grain={grain}
                      emptyTitle={
                        backendConfigured && orders.length === 0
                          ? 'Time-series order history unavailable'
                          : 'No sales recorded in this period'
                      }
                      emptyDescription={
                        backendConfigured && orders.length === 0
                          ? 'Event totals are shown above from /event/getAll. Daily, weekly, and monthly trend charts populate once timestamped records are available from /orders.'
                          : 'Switch date range or load demo data to preview daily, weekly, and monthly ticket sales velocity.'
                      }
                      emptyActionLabel={
                        !backendConfigured && import.meta.env.DEV && !isDemoMode
                          ? 'Load Demo Data'
                          : 'View Orders'
                      }
                      onEmptyAction={() =>
                        !backendConfigured && import.meta.env.DEV && !isDemoMode
                          ? setDemoMode(true)
                          : navigate('/orders')
                      }
                    />
                  </CardContent>
                </Card>
              )}

              {/* 3C. Secondary Analytical Section (Event Sales Breakdown) */}
              <Card>
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-tw-ink">
                        {activeTab === 'sales'
                          ? 'Event revenue & recent orders'
                          : activeTab === 'events'
                            ? 'Zone inventory overview'
                            : activeTab === 'operations'
                              ? 'Active complimentary allocations'
                              : 'Event sales breakdown'}
                      </h2>
                      <p className="mt-0.5 text-xs text-tw-ink-muted">
                        {activeTab === 'sales'
                          ? 'Event-wise ticket revenue and recent commercial orders'
                          : activeTab === 'events'
                            ? 'Live seat availability and held inventory across zones'
                            : activeTab === 'operations'
                              ? 'Issued complimentary passes and current utilization'
                              : 'Tickets sold across your events'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          activeTab === 'sales'
                            ? '/orders'
                            : activeTab === 'operations'
                              ? '/free-tickets'
                              : '/events'
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-tw-ink hover:underline"
                    >
                      {activeTab === 'sales'
                        ? 'All orders'
                        : activeTab === 'operations'
                          ? 'Manage allocations'
                          : 'All events'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {activeTab === 'events' ? (
                    zones.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-tw-border bg-tw-canvas/60 py-8 text-center text-xs text-tw-ink-muted">
                        No event zones configured yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E9ECE8]">
                        {zones.map((zone) => {
                          const parentEvent = events.find((e) => e.id === zone.eventId)
                          const isLow =
                            zone.capacity > 0 &&
                            (zone.available <= 0 || zone.available / zone.capacity <= 0.2)
                          return (
                            <button
                              key={zone.id}
                              type="button"
                              onClick={() => navigate(`/events/${zone.eventId}/zones/${zone.id}`)}
                              className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg px-2 -mx-2 py-3 text-left transition-colors hover:bg-tw-canvas/60"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="truncate text-sm font-semibold text-tw-ink">
                                    {zone.name}
                                  </p>
                                  {zone.available < 0 ? (
                                    <Badge variant="danger">Negative Avail</Badge>
                                  ) : isLow ? (
                                    <Badge variant="draft">Low Stock</Badge>
                                  ) : null}
                                </div>
                                <p className="truncate text-xs text-tw-ink-muted">
                                  {parentEvent?.name || 'Event'} · {zone.categories.length}{' '}
                                  {zone.categories.length === 1 ? 'category' : 'categories'}
                                </p>
                              </div>
                              <div className="shrink-0 text-right tw-tabular">
                                <p className="text-sm font-bold text-tw-ink">
                                  {formatNumber(zone.available)} available
                                </p>
                                <p className="text-[11px] text-tw-ink-muted">
                                  {formatNumber(zone.sold)} sold · {formatNumber(zone.hold)} held
                                </p>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    )
                  ) : activeTab === 'operations' ? (
                    allocations.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-tw-border bg-tw-canvas/60 py-8 text-center text-xs text-tw-ink-muted">
                        No complimentary ticket allocations recorded yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E9ECE8]">
                        {allocations.slice(0, 5).map((alloc) => {
                          const remaining = Math.max(
                            0,
                            alloc.quantity - alloc.usedQuantity - alloc.returnedQuantity
                          )
                          return (
                            <div
                              key={alloc.id}
                              className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-tw-ink">
                                  {alloc.toName} · {alloc.eventName}
                                </p>
                                <p className="text-xs text-tw-ink-muted">
                                  {alloc.zoneName || 'All zones'} · {alloc.toRole} ·{' '}
                                  {alloc.syncStatus === 'LOCAL_ONLY' ? 'Local sync' : 'Synced'}
                                </p>
                              </div>
                              <div className="text-right tw-tabular">
                                <p className="text-sm font-bold text-tw-ink">
                                  {formatNumber(alloc.usedQuantity)} / {formatNumber(alloc.quantity)}{' '}
                                  used
                                </p>
                                <p className="text-[11px] text-tw-ink-muted">
                                  {formatNumber(remaining)} unused
                                </p>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )
                  ) : eventBreakdown.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-tw-border bg-tw-canvas/60 py-8 text-center text-xs text-tw-ink-muted">
                      No events loaded yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {eventBreakdown.map((evt) => {
                        const barWidthPct =
                          evt.totalCapacity > 0
                            ? Math.min(100, (evt.ticketsSold / evt.totalCapacity) * 100)
                            : 0
                        return (
                          <div key={evt.id} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => navigate(`/events/${evt.id}`)}
                                  className="truncate text-sm font-semibold text-tw-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal rounded"
                                >
                                  {evt.name}
                                </button>
                                {evt.status === 'DRAFT' && <Badge variant="draft">Draft</Badge>}
                              </div>
                              <div className="shrink-0 text-right tw-tabular">
                                <span className="text-sm font-bold text-tw-ink">
                                  {activeTab === 'sales'
                                    ? formatCurrencyINR(evt.revenue)
                                    : formatNumber(evt.ticketsSold)}
                                </span>
                                <span className="ml-1.5 text-xs text-tw-ink-muted">
                                  {evt.totalCapacity > 0
                                    ? `/ ${formatNumber(evt.totalCapacity)} (${evt.sellThroughPct.toFixed(0)}%)`
                                    : 'No zones'}
                                </span>
                              </div>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECEEE9]">
                              <div
                                className={cn(
                                  'h-full rounded-full transition-all duration-300',
                                  evt.status === 'PUBLISHED' ? 'bg-[#A8C000]' : 'bg-[#CBD0C5]'
                                )}
                                style={{ width: `${barWidthPct}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}

                      {activeTab === 'sales' && orders.length > 0 && (
                        <div className="border-t border-[#E9ECE8] pt-4 space-y-2.5">
                          <p className="text-xs font-semibold uppercase tracking-wider text-tw-ink-muted">
                            Latest orders
                          </p>
                          <div className="divide-y divide-[#E9ECE8]">
                            {orders.slice(0, 4).map((ord) => (
                              <button
                                key={ord.id}
                                type="button"
                                onClick={() => navigate(`/orders/${ord.id}`)}
                                className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-tw-canvas/60 rounded-lg px-2 -mx-2"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-tw-ink">
                                    <span className="font-mono">{ord.orderNumber}</span> ·{' '}
                                    {ord.customerName}
                                  </p>
                                  <p className="truncate text-[11px] text-tw-ink-muted">
                                    {ord.eventName} · {ord.ticketCount}{' '}
                                    {ord.ticketCount === 1 ? 'ticket' : 'tickets'}
                                  </p>
                                </div>
                                <div className="shrink-0 text-right tw-tabular">
                                  <p className="text-xs font-bold text-tw-ink">
                                    {formatCurrencyINR(ord.totalAmount)}
                                  </p>
                                  <p className="text-[10px] font-semibold text-tw-ink-muted uppercase">
                                    {ord.paymentStatus}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* RIGHT SUPPORTING SIDEBAR */}
            <aside className="min-w-0 space-y-5" aria-label="Operations summary sidebar">
              {/* R1. Recent Activity */}
              <Card>
                <CardContent className="p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-tw-ink">Recent activity</h2>
                    <button
                      type="button"
                      onClick={() => navigate('/orders')}
                      className="text-xs font-semibold text-tw-ink-muted hover:text-tw-ink"
                    >
                      View all
                    </button>
                  </div>

                  {recentActivity.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-tw-border bg-tw-canvas/60 px-3 py-5 text-center text-xs text-tw-ink-muted">
                      No recent orders, check-ins, or allocations recorded yet.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {recentActivity.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => navigate(item.actionTo)}
                            className="group flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-tw-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
                          >
                            <span
                              aria-hidden="true"
                              className={cn(
                                'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                                ACTIVITY_DOT_CLASSES[item.kind] ?? 'bg-tw-ink-muted'
                              )}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-tw-ink group-hover:underline">
                                {item.title}
                              </p>
                              <p className="truncate text-[11px] text-tw-ink-muted">
                                {item.description}
                              </p>
                              <p className="mt-0.5 text-[10px] text-tw-ink-muted/80 tw-tabular">
                                {formatShortActivityTime(item.timestamp)}
                              </p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              {/* R2. Operational Alerts */}
              <Card>
                <CardContent className="p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-tw-ink">Operational alerts</h2>
                    {operationalAlerts.some((a) => a.tone === 'warning' || a.tone === 'danger') && (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    )}
                  </div>

                  <div className="divide-y divide-[#E9ECE8]">
                    {operationalAlerts.map((alert) => (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => navigate(alert.actionTo)}
                        className="flex w-full items-center justify-between gap-3 py-2.5 text-left first:pt-0 last:pb-0 transition-colors hover:bg-tw-canvas/60 rounded-lg px-1.5 -mx-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-tw-ink">{alert.label}</p>
                          <p className="truncate text-[11px] text-tw-ink-muted">{alert.detail}</p>
                        </div>
                        <span
                          className={cn(
                            'shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold tw-tabular',
                            alert.tone === 'danger' &&
                              'border-red-200 bg-red-50 text-red-700',
                            alert.tone === 'warning' &&
                              'border-amber-200 bg-amber-50 text-amber-800',
                            alert.tone === 'info' &&
                              'border-sky-200 bg-sky-50 text-sky-700',
                            alert.tone === 'neutral' &&
                              'border-tw-border bg-tw-canvas text-tw-ink'
                          )}
                        >
                          {alert.valueText}
                        </span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* R3. Quick Access */}
              <Card>
                <CardContent className="p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-tw-ink">Quick access</h2>
                  <div className="divide-y divide-[#E9ECE8]">
                    {[
                      { label: 'Manage events', to: '/events', icon: CalendarDays },
                      { label: 'View orders', to: '/orders', icon: Receipt },
                      { label: 'Manage team', to: '/team', icon: Users },
                      { label: 'Free tickets', to: '/free-tickets', icon: TicketCheck },
                    ].map((link) => {
                      const Icon = link.icon
                      return (
                        <button
                          key={link.to}
                          type="button"
                          onClick={() => navigate(link.to)}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2 text-left text-xs font-semibold text-tw-ink transition-colors hover:text-[#556600] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal rounded-lg px-1 -mx-1"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Icon className="h-4 w-4 text-tw-ink-muted" />
                            {link.label}
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 text-tw-ink-muted" />
                        </button>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* R4. Help & Resources */}
              <Card>
                <CardContent className="p-5 space-y-2.5">
                  <h2 className="text-sm font-semibold text-tw-ink">Help &amp; resources</h2>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-tw-ink-muted">
                    <button
                      type="button"
                      onClick={() => setHelpTopic('documentation')}
                      className="hover:text-tw-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal rounded"
                    >
                      Documentation
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setHelpTopic('support')}
                      className="hover:text-tw-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal rounded"
                    >
                      Support
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setHelpTopic('status')}
                      className="inline-flex items-center gap-1.5 hover:text-tw-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal rounded"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          isOnline ? 'bg-emerald-500' : 'bg-red-500'
                        )}
                      />
                      System status
                    </button>
                  </div>
                </CardContent>
              </Card>
            </aside>
          </div>
        )}

        {/* Help & Resources Dialog */}
        <Dialog open={helpTopic !== null} onOpenChange={(open) => !open && setHelpTopic(null)}>
          <DialogContent className="max-w-lg bg-white">
            {helpTopic === 'documentation' && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#556600]" />
                    Admin Operations &amp; Metric Definitions
                  </DialogTitle>
                  <DialogDescription>
                    Verified operational definitions used across the Ticketwale Admin Dashboard.
                  </DialogDescription>
                </DialogHeader>
                <div className="mt-3 space-y-3 text-xs text-tw-ink leading-relaxed">
                  <div className="rounded-xl border border-tw-border bg-tw-canvas p-3">
                    <p className="font-semibold">Revenue (Gross Ticket Sales)</p>
                    <p className="mt-0.5 text-tw-ink-muted">
                      Sum of gross order totals for confirmed/paid ticket transactions, excluding
                      refunded, cancelled, and failed orders.
                    </p>
                  </div>
                  <div className="rounded-xl border border-tw-border bg-tw-canvas p-3">
                    <p className="font-semibold">Tickets Sold (Paid &amp; Issued)</p>
                    <p className="mt-0.5 text-tw-ink-muted">
                      Total paid &amp; issued attendee tickets. Complimentary allocations issued to
                      Sub Admins or Admins are tracked separately under Free Tickets.
                    </p>
                  </div>
                  <div className="rounded-xl border border-tw-border bg-tw-canvas p-3">
                    <p className="font-semibold">Check-in Rate &amp; Event Performance</p>
                    <p className="mt-0.5 text-tw-ink-muted">
                      Check-in rate = verified gate check-ins ÷ valid issued tickets. Event
                      sell-through = tickets sold ÷ published zone capacity.
                    </p>
                  </div>
                </div>
              </>
            )}

            {helpTopic === 'support' && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#556600]" />
                    Operations Support
                  </DialogTitle>
                  <DialogDescription>
                    Escalation channels for event inventory, orders, and staff access issues.
                  </DialogDescription>
                </DialogHeader>
                <div className="mt-3 space-y-2.5 text-xs text-tw-ink">
                  <div className="rounded-xl border border-tw-border bg-tw-canvas p-3 space-y-1">
                    <p className="font-semibold">Organization Support Contact</p>
                    <p className="text-tw-ink-muted">
                      Email: {organization?.supportEmail || 'support@ticketwale.live'}
                    </p>
                    {organization?.supportPhone && (
                      <p className="text-tw-ink-muted">Phone: {organization.supportPhone}</p>
                    )}
                  </div>
                  <p className="text-tw-ink-muted leading-relaxed">
                    Note: Event creation, deletion, and Organization Setup belong exclusively to
                    the Organizer account per Ticketwale role governance.
                  </p>
                </div>
              </>
            )}

            {helpTopic === 'status' && (
              <>
                <DialogHeader>
                  <DialogTitle>System Status</DialogTitle>
                  <DialogDescription>
                    Live browser connectivity and API backend integration state.
                  </DialogDescription>
                </DialogHeader>
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-tw-border bg-tw-canvas px-3 py-2.5">
                    <span className="font-medium text-tw-ink">Network connectivity</span>
                    <Badge variant={isOnline ? 'published' : 'danger'}>
                      {isOnline ? 'Online' : 'Offline'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-tw-border bg-tw-canvas px-3 py-2.5">
                    <span className="font-medium text-tw-ink">API transport</span>
                    <Badge variant={backendConfigured ? 'published' : 'preview'}>
                      {backendConfigured ? 'Live Backend Configured' : 'Local Dev Workspace'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-tw-border bg-tw-canvas px-3 py-2.5">
                    <span className="font-medium text-tw-ink">Orders &amp; scan feeds</span>
                    <Badge variant={backendConfigured && orders.length > 0 ? 'published' : 'neutral'}>
                      {backendConfigured
                        ? orders.length > 0
                          ? 'Connected'
                          : 'Awaiting Endpoint Data'
                        : isDemoMode
                          ? 'Demo Preview'
                          : 'Empty'}
                    </Badge>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  )
}
