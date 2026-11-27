import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Receipt, RefreshCw, Search, XCircle } from 'lucide-react'
import { KpiCard } from '@/components/shared/KpiCard'
import { ServiceUnavailableState } from '@/components/shared/ServiceUnavailableState'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/controls'
import { Input } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule } from '@/lib/permissions'
import { formatCurrencyINR, formatNumber } from '@/lib/utils'
import type { OrderRecord } from '@/types/ticketwale'

/**
 * Page 13 — Orders List (/orders).
 * Responsive desktop table + mobile card list separating commercial orders from issued tickets.
 */
export function OrdersPage() {
  const navigate = useNavigate()
  const { currentUser, orders, events, backendConfigured, retryFetch } = useAppSession()
  const [search, setSearch] = useState('')
  const [eventFilter, setEventFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderRecord['orderStatus']>('ALL')

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((ord) => {
      if (eventFilter !== 'ALL' && ord.eventId !== eventFilter) return false
      if (statusFilter !== 'ALL' && ord.orderStatus !== statusFilter) return false
      if (!q) return true
      return (
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.customerName.toLowerCase().includes(q) ||
        ord.eventName.toLowerCase().includes(q)
      )
    })
  }, [orders, eventFilter, statusFilter, search])

  if (!currentUser || !canAccessModule(currentUser.role, 'orders')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Orders history is accessible only to Organizer and Admin accounts."
      />
    )
  }

  const confirmedCount = orders.filter((o) => o.orderStatus === 'CONFIRMED').length
  const cancelledCount = orders.filter((o) => o.orderStatus === 'CANCELLED').length
  const paidTotal = orders
    .filter((o) => o.paymentStatus === 'PAID')
    .reduce((sum, o) => sum + o.totalAmount, 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Orders</h1>
          <p className="mt-1 text-sm text-tw-ink-muted">
            Commercial booking transactions separate from issued ticket passes. Buyer credentials
            remain masked.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={() => void retryFetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Total Orders" value={formatNumber(orders.length)} icon={Receipt} />
        <KpiCard
          label="Confirmed Paid"
          value={formatCurrencyINR(paidTotal)}
          hint={`${confirmedCount} orders`}
          icon={CheckCircle2}
        />
        <KpiCard label="Cancelled / Refunded" value={formatNumber(cancelledCount)} icon={XCircle} />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
            <Input
              placeholder="Search order # or buyer"
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="h-10 rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink"
            aria-label="Filter orders by event"
          >
            <option value="ALL">All events</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>

        <Tabs
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as 'ALL' | OrderRecord['orderStatus'])}
        >
          <TabsList>
            <TabsTrigger value="ALL">All</TabsTrigger>
            <TabsTrigger value="CONFIRMED">Confirmed</TabsTrigger>
            <TabsTrigger value="PENDING">Pending</TabsTrigger>
            <TabsTrigger value="CANCELLED">Cancelled</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {filteredOrders.length === 0 ? (
        backendConfigured && orders.length === 0 ? (
          <ServiceUnavailableState variant="orders" onRetry={() => void retryFetch()} />
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-sm text-tw-ink-muted">
              No order transactions match the active filters.
            </CardContent>
          </Card>
        )
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-tw-border bg-tw-canvas text-tw-ink-muted uppercase">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Order #</th>
                    <th className="px-4 py-3 font-semibold">Buyer</th>
                    <th className="px-4 py-3 font-semibold">Event / Zone</th>
                    <th className="px-4 py-3 font-semibold">Qty &amp; Amount</th>
                    <th className="px-4 py-3 font-semibold">Payment</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tw-border">
                  {filteredOrders.map((ord) => (
                    <tr
                      key={ord.id}
                      onClick={() => navigate(`/orders/${ord.id}`)}
                      className="cursor-pointer hover:bg-tw-canvas/60"
                    >
                      <td className="px-4 py-3.5 font-mono font-semibold text-tw-ink">
                        {ord.orderNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-tw-ink">{ord.customerName}</p>
                        <p className="text-tw-ink-muted">{ord.customerEmailMasked}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-tw-ink">{ord.eventName}</p>
                        <p className="text-tw-ink-muted">
                          {ord.zoneName} &bull; {ord.categoryName}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 tw-tabular">
                        <p className="font-bold text-tw-ink">{formatCurrencyINR(ord.totalAmount)}</p>
                        <p className="text-tw-ink-muted">{ord.ticketCount} ticket(s)</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            ord.paymentStatus === 'PAID'
                              ? 'published'
                              : ord.paymentStatus === 'REFUNDED'
                                ? 'draft'
                                : ord.paymentStatus === 'FAILED'
                                  ? 'danger'
                                  : 'neutral'
                          }
                        >
                          {ord.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-tw-ink-muted">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`/orders/${ord.id}`)
                          }}
                        >
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Responsive Cards */}
          <div className="space-y-3 md:hidden">
            {filteredOrders.map((ord) => (
              <Card
                key={ord.id}
                onClick={() => navigate(`/orders/${ord.id}`)}
                className="cursor-pointer"
              >
                <CardContent className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-tw-ink">{ord.orderNumber}</span>
                    <Badge
                      variant={
                        ord.paymentStatus === 'PAID'
                          ? 'published'
                          : ord.paymentStatus === 'REFUNDED'
                            ? 'draft'
                            : 'neutral'
                      }
                    >
                      {ord.paymentStatus}
                    </Badge>
                  </div>
                  <p className="font-semibold text-sm text-tw-ink">{ord.eventName}</p>
                  <div className="flex items-center justify-between text-tw-ink-muted">
                    <span>
                      {ord.customerName} &bull; {ord.ticketCount} passes
                    </span>
                    <strong className="tw-tabular text-sm text-tw-ink">
                      {formatCurrencyINR(ord.totalAmount)}
                    </strong>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
