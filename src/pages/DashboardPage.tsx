import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowUpDown,
  BarChart3,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  IndianRupee,
  MapPin,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  Search,
  Ticket,
  Users,
  X,
} from 'lucide-react'
import { KpiCard } from '@/components/shared/KpiCard'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/controls'
import { useAppSession } from '@/context/AppSessionContext'
import { cn, formatCurrencyINR, formatDateRange, formatNumber } from '@/lib/utils'

const PAGE_SIZE = 8

type SortField = 'name' | 'date' | 'zones' | 'revenue'
type SortDir = 'asc' | 'desc'

export function DashboardPage() {
  const {
    currentUser,
    organization,
    backendConfigured,
    isDemoMode,
    setDemoMode,
    events,
    metrics,
    dashboardStatus,
    dashboardError,
    retryFetch,
  } = useAppSession()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL')
  const [sortField, setSortField] = useState<SortField>('revenue')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [page, setPage] = useState(1)

  const publishedCount = useMemo(
    () => events.filter((evt) => evt.status === 'PUBLISHED').length,
    [events]
  )
  const draftCount = useMemo(
    () => events.filter((evt) => evt.status === 'DRAFT').length,
    [events]
  )

  const filteredAndSortedEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = events.filter((evt) => {
      if (statusFilter !== 'ALL' && evt.status !== statusFilter) return false
      if (!q) return true
      return (
        evt.name.toLowerCase().includes(q) ||
        evt.category.toLowerCase().includes(q) ||
        evt.city.toLowerCase().includes(q) ||
        evt.venueName.toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) => {
      let cmp = 0
      if (sortField === 'name') cmp = a.name.localeCompare(b.name)
      else if (sortField === 'date')
        cmp = new Date(a.eventStartsAt).getTime() - new Date(b.eventStartsAt).getTime()
      else if (sortField === 'zones') cmp = a.zonesCount - b.zonesCount
      else cmp = a.revenue - b.revenue
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [events, statusFilter, searchQuery, sortField, sortDir])

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedEvents.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedEvents = filteredAndSortedEvents.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  )

  if (!currentUser) return null

  const isLoading = dashboardStatus === 'loading'
  const isError = dashboardStatus === 'error'
  const showDemoBadge = isDemoMode && !backendConfigured
  const hasActiveFilter = searchQuery.trim().length > 0 || statusFilter !== 'ALL'

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir(field === 'name' || field === 'date' ? 'asc' : 'desc')
    }
  }

  const clearFilters = () => {
    setSearchQuery('')
    setStatusFilter('ALL')
    setPage(1)
  }

  return (
    <div className="flex w-full flex-col gap-6">
      {/* A. Compact Professional Page Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              Dashboard
            </h1>
            <Badge variant="lime">Organizer</Badge>
            {showDemoBadge && (
              <Badge variant="preview" title="Isolated development demo dataset">
                Demo Data
              </Badge>
            )}
          </div>
          <p className="text-sm text-tw-ink-muted">
            Manage your organization, events and ticket operations.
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
          <Button size="default" onClick={() => navigate('/events/create')}>
            <Plus className="h-4 w-4" />
            Create New Event
          </Button>
        </div>
      </div>

      {/* Organization Setup Callout (when unconfigured) */}
      {!organization && (
        <StateBanner
          tone="warning"
          title="Complete your Organization Setup"
          description="Set your official organization name, support email, and logo before launching public events."
          action={
            <Button size="sm" onClick={() => navigate('/organizations/create')}>
              <Building2 className="h-3.5 w-3.5" />
              Setup Organization
            </Button>
          }
        />
      )}

      {/* API Error State with Retry */}
      {isError && (
        <StateBanner
          tone="error"
          title="Unable to load Organizer data"
          description={dashboardError ?? 'An API error occurred while loading metrics and events.'}
          action={
            <Button variant="secondary" size="sm" onClick={() => void retryFetch()}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          }
        />
      )}

      {/* B. Organizer Metrics */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <Card key={idx} className="h-[118px] animate-pulse bg-white">
              <CardContent className="p-5 space-y-4">
                <div className="h-4 w-24 rounded bg-tw-subtle" />
                <div className="h-7 w-28 rounded bg-tw-subtle" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Revenue"
            value={metrics ? formatCurrencyINR(metrics.revenue) : '—'}
            hint={showDemoBadge ? 'Demo data' : metrics ? undefined : 'No API data'}
            icon={IndianRupee}
          />
          <KpiCard
            label="Tickets Sold"
            value={metrics ? formatNumber(metrics.ticketsSold) : '—'}
            hint={showDemoBadge ? 'Demo data' : metrics ? undefined : 'No API data'}
            icon={Ticket}
          />
          <KpiCard
            label="Active Events"
            value={metrics ? formatNumber(metrics.activeEvents) : '—'}
            hint={showDemoBadge ? 'Demo data' : metrics ? undefined : 'No API data'}
            icon={CalendarDays}
          />
          <KpiCard
            label="Today's Check-ins"
            value={metrics ? formatNumber(metrics.todaysCheckIns) : '—'}
            hint={showDemoBadge ? 'Demo data' : metrics ? undefined : 'No API data'}
            icon={QrCode}
          />
        </div>
      )}

      {/* D. Compact Contextual Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-tw-border bg-white px-4 py-2.5">
        <span className="text-xs font-semibold text-tw-ink-muted">Quick actions</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/events/create')}
            className="h-8 text-xs font-semibold text-tw-ink"
          >
            <Plus className="h-3.5 w-3.5 text-[#4D7C0F]" />
            Create Event
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/team')}
            className="h-8 text-xs font-semibold text-tw-ink"
          >
            <Users className="h-3.5 w-3.5 text-tw-ink-muted" />
            Manage Team
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/analytics')}
            className="h-8 text-xs font-semibold text-tw-ink"
          >
            <BarChart3 className="h-3.5 w-3.5 text-tw-ink-muted" />
            View Analytics
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/tickets')}
            className="h-8 text-xs font-semibold text-tw-ink"
          >
            <Ticket className="h-3.5 w-3.5 text-tw-ink-muted" />
            Manage Tickets
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/orders')}
            className="h-8 text-xs font-semibold text-tw-ink"
          >
            <Receipt className="h-3.5 w-3.5 text-tw-ink-muted" />
            View Orders
          </Button>
        </div>
      </div>

      {/* C. Full-Width Events Overview Table with Status Summary Strip */}
      <Card className="w-full overflow-hidden">
        {/* Compact Event Status Summary + Controls Header */}
        <div className="flex flex-col gap-4 border-b border-tw-border px-5 py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <h2 className="text-base font-semibold text-tw-ink">Events</h2>
                <p className="text-xs text-tw-ink-muted">
                  Click any event row to view details, zones, and capacity.
                </p>
              </div>

              {/* Compact Event Status Summary Strip */}
              <div className="flex items-center divide-x divide-tw-border rounded-xl border border-tw-border bg-tw-canvas/80 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL')
                    setPage(1)
                  }}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1.5 rounded-l-xl transition-colors',
                    statusFilter === 'ALL'
                      ? 'bg-white font-semibold text-tw-ink'
                      : 'text-tw-ink-muted hover:text-tw-ink'
                  )}
                >
                  <span>All events</span>
                  <span className="tw-tabular font-bold text-tw-ink">{events.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('PUBLISHED')
                    setPage(1)
                  }}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1.5 transition-colors',
                    statusFilter === 'PUBLISHED'
                      ? 'bg-white font-semibold text-emerald-700'
                      : 'text-tw-ink-muted hover:text-tw-ink'
                  )}
                >
                  <span>Published</span>
                  <span className="tw-tabular font-bold text-emerald-700">{publishedCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('DRAFT')
                    setPage(1)
                  }}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1.5 rounded-r-xl transition-colors',
                    statusFilter === 'DRAFT'
                      ? 'bg-white font-semibold text-amber-800'
                      : 'text-tw-ink-muted hover:text-tw-ink'
                  )}
                >
                  <span>Drafts</span>
                  <span className="tw-tabular font-bold text-amber-800">{draftCount}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-tw-ink-muted" />
                <Input
                  placeholder="Search events..."
                  className="h-9 pl-9 pr-8 text-xs"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setPage(1)
                  }}
                  aria-label="Search events overview"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setPage(1)
                    }}
                    className="absolute right-2.5 top-2 rounded p-0.5 text-tw-ink-muted hover:text-tw-ink"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <Tabs
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v as 'ALL' | 'PUBLISHED' | 'DRAFT')
                  setPage(1)
                }}
              >
                <TabsList className="h-9">
                  <TabsTrigger value="ALL" className="px-3 py-1 text-xs">
                    All
                  </TabsTrigger>
                  <TabsTrigger value="PUBLISHED" className="px-3 py-1 text-xs">
                    Published
                  </TabsTrigger>
                  <TabsTrigger value="DRAFT" className="px-3 py-1 text-xs">
                    Draft
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              {hasActiveFilter && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="h-9 text-xs text-tw-ink-muted"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-12 w-full animate-pulse rounded-xl bg-tw-canvas" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-tw-border bg-tw-canvas text-tw-ink-muted">
              <CalendarDays className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-tw-ink">No events yet</h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-tw-ink-muted">
              Create your first event to start managing ticket sales and venue operations.
            </p>
            <Button
              size="sm"
              className="mt-5"
              onClick={() => navigate('/events/create')}
            >
              <Plus className="h-4 w-4" />
              Create Event
            </Button>
          </div>
        ) : filteredAndSortedEvents.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="text-sm font-semibold text-tw-ink">No matching events</p>
            <p className="text-xs text-tw-ink-muted">
              No events match your current search query or status filter.
            </p>
            <Button type="button" variant="secondary" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : (
          <>
            {/* Responsive Mobile Cards (< md) */}
            <div className="divide-y divide-tw-border md:hidden">
              {paginatedEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="p-4 space-y-3 hover:bg-tw-canvas/60 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={evt.status === 'PUBLISHED' ? 'published' : 'draft'}>
                          {evt.status}
                        </Badge>
                        <Badge variant="neutral">{evt.category}</Badge>
                      </div>
                      <p className="text-sm font-semibold text-tw-ink">{evt.name}</p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/events/${evt.id}`)}
                    >
                      View
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-tw-ink-muted">
                    <span>{formatDateRange(evt.eventStartsAt, evt.eventEndsAt)}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {evt.city}, {evt.state}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs tw-tabular pt-1 border-t border-tw-border/60">
                    <span className="text-tw-ink-muted">{evt.zonesCount} Zones</span>
                    <span className="font-semibold text-tw-ink">
                      {formatCurrencyINR(evt.revenue)} &bull; {formatNumber(evt.ticketsSold)} sold
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Full-Width Desktop Table (>= md) */}
            <div className="hidden md:block w-full overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-tw-border bg-tw-canvas/80 text-[11px] font-semibold uppercase tracking-wide text-tw-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1.5 hover:text-tw-ink"
                      >
                        Event name
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleSort('date')}
                        className="inline-flex items-center gap-1.5 hover:text-tw-ink"
                      >
                        Event date
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5">Location</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('zones')}
                        className="inline-flex items-center gap-1.5 hover:text-tw-ink"
                      >
                        Zones
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('revenue')}
                        className="inline-flex items-center gap-1.5 hover:text-tw-ink"
                      >
                        Sales summary
                        <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tw-border bg-white">
                  {paginatedEvents.map((evt) => (
                    <tr
                      key={evt.id}
                      onClick={() => navigate(`/events/${evt.id}`)}
                      className="cursor-pointer transition-colors hover:bg-tw-canvas/65"
                    >
                      <td className="px-5 py-4">
                        <p className="text-[13px] font-semibold text-tw-ink">{evt.name}</p>
                        <p className="mt-0.5 text-[11px] text-tw-ink-muted truncate max-w-[280px]">
                          {evt.venueName}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant="neutral">{evt.category}</Badge>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-tw-ink-muted tw-tabular">
                        {formatDateRange(evt.eventStartsAt, evt.eventEndsAt)}
                      </td>
                      <td className="px-4 py-4 text-tw-ink-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-tw-ink-muted" />
                          {evt.city}, {evt.state}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={evt.status === 'PUBLISHED' ? 'published' : 'draft'}>
                          {evt.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-tw-ink tw-tabular">
                        {evt.zonesCount}
                      </td>
                      <td className="px-4 py-4 text-right tw-tabular">
                        <p className="text-[13px] font-semibold text-tw-ink">
                          {formatCurrencyINR(evt.revenue)}
                        </p>
                        <p className="text-[11px] text-tw-ink-muted">
                          {formatNumber(evt.ticketsSold)} tickets
                        </p>
                      </td>
                      <td
                        className="px-5 py-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate(`/events/${evt.id}`)}
                        >
                          View event
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-tw-border px-5 py-3 text-xs text-tw-ink-muted">
                <span className="tw-tabular">
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
