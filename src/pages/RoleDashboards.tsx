import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  IndianRupee,
  QrCode,
  ScanLine,
  Ticket,
  TicketCheck,
  Users,
} from 'lucide-react'
import { KpiCard } from '@/components/shared/KpiCard'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAppSession } from '@/context/AppSessionContext'
import { formatCurrencyINR, formatNumber } from '@/lib/utils'

export function AdminDashboardPage() {
  const { currentUser, metrics, events } = useAppSession()
  const navigate = useNavigate()
  if (!currentUser) return null

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              Admin Dashboard
            </h1>
            <Badge variant="lime">Administrator</Badge>
          </div>
          <p className="text-sm text-tw-ink-muted">
            Manage event operations, zones, ticket inventory, and subordinate team accounts.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Revenue"
          value={metrics ? formatCurrencyINR(metrics.revenue) : '—'}
          icon={IndianRupee}
        />
        <KpiCard
          label="Tickets Sold"
          value={metrics ? formatNumber(metrics.ticketsSold) : '—'}
          icon={Ticket}
        />
        <KpiCard
          label="Active Events"
          value={metrics ? formatNumber(metrics.activeEvents) : '—'}
          icon={CalendarDays}
        />
        <KpiCard
          label="Today's Check-ins"
          value={metrics ? formatNumber(metrics.todaysCheckIns) : '—'}
          icon={QrCode}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-tw-ink">Events &amp; Zones</p>
            <p className="mt-0.5 text-xs text-tw-ink-muted">
              {events.length} operational event(s)
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/events')}>
            Open <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Card>
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-tw-ink">Tickets</p>
            <p className="mt-0.5 text-xs text-tw-ink-muted">Global &amp; event inventory</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/tickets')}>
            Open <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Card>
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-tw-ink">Orders</p>
            <p className="mt-0.5 text-xs text-tw-ink-muted">Customer transactions</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/orders')}>
            Open <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Card>
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-tw-ink">Team</p>
            <p className="mt-0.5 text-xs text-tw-ink-muted">Sub Admins &amp; Gate Staff</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/team')}>
            Open <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Card>
      </div>
    </div>
  )
}

export function SubAdminDashboardPage() {
  const { currentUser, metrics } = useAppSession()
  const navigate = useNavigate()
  if (!currentUser) return null

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              Sub Admin Dashboard
            </h1>
            <Badge variant="lime">Sub Admin</Badge>
          </div>
          <p className="text-sm text-tw-ink-muted">
            Coordinate Gate Staff, manage complimentary returns, and run venue QR scanning.
          </p>
        </div>

        <Button onClick={() => navigate('/scanner')}>
          <ScanLine className="h-4 w-4" />
          Open Scanner
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Checked in" value={metrics ? formatNumber(metrics.checkedIn) : '—'} icon={CheckCircle2} />
        <KpiCard label="Total Tickets" value={metrics ? formatNumber(metrics.totalTickets) : '—'} icon={Ticket} />
        <KpiCard label="Pending" value={metrics ? formatNumber(metrics.pendingCheckIns) : '—'} icon={Clock} />
        <KpiCard label="Invalid scans" value={metrics ? formatNumber(metrics.invalidScans) : '—'} icon={AlertCircle} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-tw-ink" />
              <div>
                <p className="text-sm font-bold text-tw-ink">Gate Staff Team</p>
                <p className="text-xs text-tw-ink-muted">Create and manage Gate Staff accounts</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/team')}>
              Manage Team
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TicketCheck className="h-5 w-5 text-tw-ink" />
              <div>
                <p className="text-sm font-bold text-tw-ink">Free Tickets</p>
                <p className="text-xs text-tw-ink-muted">View local history &amp; return unused</p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/free-tickets')}>
              Open
            </Button>
          </CardContent>
        </Card>
      </div>

      <StateBanner
        tone="warning"
        title="Backend QR validation API pending"
        description="Scanner reads raw QR payloads only until the validation endpoint is connected."
      />
    </div>
  )
}

export function GateStaffDashboardPage() {
  const { currentUser, metrics } = useAppSession()
  const navigate = useNavigate()
  if (!currentUser) return null

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              Gate Staff Dashboard
            </h1>
            <Badge variant="lime">Gate Staff</Badge>
          </div>
          <p className="text-sm text-tw-ink-muted">
            Scan attendee QR tickets and verify venue entry.
          </p>
        </div>

        <Button onClick={() => navigate('/scanner')}>
          <ScanLine className="h-4 w-4" />
          Open Scanner
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Checked in" value={metrics ? formatNumber(metrics.checkedIn) : '—'} icon={CheckCircle2} />
        <KpiCard label="Total Tickets" value={metrics ? formatNumber(metrics.totalTickets) : '—'} icon={Ticket} />
        <KpiCard label="Pending" value={metrics ? formatNumber(metrics.pendingCheckIns) : '—'} icon={Clock} />
        <KpiCard label="Invalid scans" value={metrics ? formatNumber(metrics.invalidScans) : '—'} icon={AlertCircle} />
      </div>

      <StateBanner
        tone="warning"
        title="Backend QR validation API pending"
        description="Scanner captures raw QR payloads only. Entry will never show as confirmed without backend validation."
      />
    </div>
  )
}
