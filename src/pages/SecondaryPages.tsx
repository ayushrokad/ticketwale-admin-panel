import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  KeyRound,
  LogOut,
  Mail,
  QrCode,
  Search,
  Ticket,
  TicketCheck,
  Trash2,
} from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
import { KpiCard } from '@/components/shared/KpiCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule, ROLE_LABELS } from '@/lib/permissions'
import { ticketwaleApi } from '@/services/ticketwaleApi'
import { formatNumber, getInitials } from '@/lib/utils'
import type { ApiPendingResult } from '@/types/ticketwale'

export function AnalyticsPage() {
  const { currentUser, events, zones } = useAppSession()
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedEventId, setExpandedEventId] = useState<string | null>(events[0]?.id ?? null)

  if (!currentUser || !canAccessModule(currentUser.role, 'analytics')) {
    return (
      <StateBanner
        tone="error"
        title="Organizer-Only Analytics"
        description="Analytics is hidden for Admin, Sub Admin, and Gate Staff accounts in the Ticketwale architecture."
      />
    )
  }

  const filteredEvents = events.filter((e) =>
    e.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  )

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Analytics</h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Organization-wide event and zone performance (Organizer exclusive).
        </p>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
        <Input
          placeholder="Search event analytics"
          className="pl-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <KpiCard label="Total Events" value={formatNumber(events.length)} icon={BarChart3} highlight />
        <KpiCard label="Total Zones" value={formatNumber(zones.length)} icon={Ticket} />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-tw-ink-muted">
          Event Performance ({filteredEvents.length} total)
        </p>
        {filteredEvents.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-tw-ink-muted">
              No analytics records available yet.
            </CardContent>
          </Card>
        ) : (
          filteredEvents.map((evt) => {
            const evtZones = zones.filter((z) => z.eventId === evt.id)
            const sold = evtZones.reduce((acc, z) => acc + z.sold, 0)
            const available = evtZones.reduce((acc, z) => acc + z.available, 0)
            const hold = evtZones.reduce((acc, z) => acc + z.hold, 0)
            const expanded = expandedEventId === evt.id

            return (
              <Card key={evt.id}>
                <button
                  type="button"
                  onClick={() => setExpandedEventId(expanded ? null : evt.id)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left"
                >
                  <div>
                    <p className="text-base font-bold text-tw-ink">{evt.name}</p>
                    <p className="text-xs text-tw-ink-muted">
                      {evtZones.length} Zone(s) &bull; Sold {formatNumber(sold)} &bull; Available{' '}
                      {formatNumber(available)} &bull; Hold {formatNumber(hold)}
                    </p>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 text-tw-ink-muted" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-tw-ink-muted" />
                  )}
                </button>
                {expanded ? (
                  <CardContent className="border-t border-tw-border pt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {evtZones.length === 0 ? (
                      <p className="text-xs text-tw-ink-muted">No zones configured for this event.</p>
                    ) : (
                      evtZones.map((zone) => (
                        <div
                          key={zone.id}
                          className="rounded-xl border border-tw-border bg-tw-canvas p-3.5 space-y-2"
                        >
                          <p className="text-sm font-bold text-tw-ink">{zone.name}</p>
                          <div className="grid grid-cols-2 gap-2 text-xs tw-tabular">
                            <div>
                              <span className="text-tw-ink-muted">Capacity:</span>{' '}
                              <strong>{zone.capacity}</strong>
                            </div>
                            <div>
                              <span className="text-tw-ink-muted">Sold:</span>{' '}
                              <strong>{zone.sold}</strong>
                            </div>
                            <div>
                              <span className="text-tw-ink-muted">Available:</span>{' '}
                              <strong>{zone.available}</strong>
                            </div>
                            <div>
                              <span className="text-tw-ink-muted">Hold:</span>{' '}
                              <strong>{zone.hold}</strong>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                ) : null}
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}

export function TicketsPage() {
  const { currentUser, tickets, events } = useAppSession()
  const [eventFilter, setEventFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((t) => {
      if (eventFilter !== 'ALL' && t.eventId !== eventFilter) return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.attendeeName.toLowerCase().includes(q) ||
        t.zoneName.toLowerCase().includes(q)
      )
    })
  }, [tickets, eventFilter, search])

  if (!currentUser || !canAccessModule(currentUser.role, 'tickets')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Ticket inventory is accessible only to Organizer and Admin accounts."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Tickets</h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Global and event-filtered inventory. Sensitive payment and internal identifiers are
          masked.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
          <Input
            placeholder="Search ticket ID or attendee"
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          className="h-10 rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink"
          aria-label="Filter tickets by event"
        >
          <option value="ALL">All events</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      </div>

      <Card className="overflow-hidden">
        {visible.length === 0 ? (
          <CardContent className="py-10 text-center text-sm text-tw-ink-muted">
            No ticket inventory records found.
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-tw-border bg-tw-canvas text-tw-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ticket ID</th>
                  <th className="px-4 py-3 font-semibold">Attendee</th>
                  <th className="px-4 py-3 font-semibold">Event / Zone</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Entry Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tw-border">
                {visible.map((t) => (
                  <tr key={t.id} className="hover:bg-tw-canvas/50">
                    <td className="px-4 py-3.5 font-mono font-semibold text-tw-ink">{t.id}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-tw-ink">{t.attendeeName}</p>
                      <p className="text-tw-ink-muted">{t.attendeePhone}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-tw-ink">{t.eventName}</p>
                      <p className="text-tw-ink-muted">
                        {t.zoneName} &bull; {t.categoryName}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={t.paymentStatus === 'PAID' ? 'published' : 'info'}>
                        {t.paymentStatus.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="neutral">{t.entryStatus.replace('_', ' ')}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

export function FreeTicketsPage() {
  const { currentUser, allocations } = useAppSession()

  if (!currentUser || !canAccessModule(currentUser.role, 'free_tickets')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Gate Staff accounts do not have access to complimentary ticket allocation."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Free Ticket Allocation</h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Hierarchy: Organizer &rarr; Admin / Sub Admin &rarr; Sub Admin returns unused tickets.
        </p>
      </div>

      <StateBanner
        tone="warning"
        title="Local-Only Allocation History"
        description="Per Ticketwale technical specs, complimentary ticket allocation history is stored locally on the device/browser and is not yet synchronized across devices."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TicketCheck className="h-4.5 w-4.5" />
            Allocation Records ({allocations.length})
          </CardTitle>
          <CardDescription>
            {currentUser.role === 'SUB_ADMIN'
              ? 'Sub Admin scope: inspect received allocations and return unused inventory.'
              : 'Track complimentary allocations issued across Admin and Sub Admin tiers.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {allocations.length === 0 ? (
            <p className="text-sm text-tw-ink-muted">No complimentary ticket allocations recorded.</p>
          ) : (
            allocations.map((alloc) => (
              <div
                key={alloc.id}
                className="flex flex-col gap-3 rounded-xl border border-tw-border bg-tw-canvas p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="lime">{alloc.status}</Badge>
                    <Badge variant="preview">Local Only</Badge>
                  </div>
                  <p className="text-sm font-bold text-tw-ink">{alloc.eventName}</p>
                  <p className="text-xs text-tw-ink-muted">
                    {alloc.fromName} ({ROLE_LABELS[alloc.fromRole]}) &rarr; {alloc.toName} (
                    {ROLE_LABELS[alloc.toRole]})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 tw-tabular text-xs">
                  <Badge variant="neutral">Issued: {alloc.quantity}</Badge>
                  <Badge variant="neutral">Used: {alloc.usedQuantity}</Badge>
                  <Badge variant="neutral">Returned: {alloc.returnedQuantity}</Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function ScannerPage() {
  const { currentUser } = useAppSession()
  const [rawQr, setRawQr] = useState('')
  const [scanResult, setScanResult] = useState<ApiPendingResult | null>(null)

  if (!currentUser || !canAccessModule(currentUser.role, 'scanner')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="QR entry scanning is available only to Sub Admin and Gate Staff accounts."
      />
    )
  }

  const handleReadQr = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rawQr.trim()) return
    const res = await ticketwaleApi.scanner.validateQrPayload(rawQr.trim())
    setScanResult(res)
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">QR Scanner</h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Gate verification workspace for {ROLE_LABELS[currentUser.role]}.
        </p>
      </div>

      <StateBanner
        tone="warning"
        title="Backend QR Validation API Pending"
        description="This scanner reads raw QR payloads only. Ticket verification and entry confirmation cannot succeed until the backend validation endpoint is connected."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-4.5 w-4.5" />
              Capture Raw QR Payload
            </CardTitle>
            <CardDescription>
              Submit a scanned/pasted QR string to verify the API boundary behavior.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleReadQr} className="space-y-4">
              <div>
                <Label htmlFor="raw-qr-input">Raw QR Data</Label>
                <Input
                  id="raw-qr-input"
                  value={rawQr}
                  onChange={(e) => setRawQr(e.target.value)}
                  placeholder="Enter or scan QR payload"
                  className="font-mono"
                />
              </div>
              <Button type="submit" className="w-full">
                Read QR Payload
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Verification Output</CardTitle>
            <CardDescription>
              Never displays a ticket as admitted without backend confirmation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {scanResult ? (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                <div className="flex items-center justify-between">
                  <Badge variant="draft">{scanResult.status}</Badge>
                  <span className="font-mono font-semibold">{scanResult.rawPayload}</span>
                </div>
                <p className="leading-relaxed">{scanResult.message}</p>
                <Button type="button" disabled className="w-full">
                  Confirm Entry (Disabled — Awaiting Validation API)
                </Button>
              </div>
            ) : (
              <p className="text-xs text-tw-ink-muted">
                Waiting for QR scan payload...
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function ScanHistoryPage() {
  const { currentUser } = useAppSession()

  if (!currentUser || !canAccessModule(currentUser.role, 'scan_history')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Scan history is restricted to Sub Admin and Gate Staff accounts."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Scan History</h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Recorded venue check-in attempts appear once backend ticket validation is enabled.
        </p>
      </div>

      <Card>
        <CardContent className="py-12 text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tw-canvas text-tw-ink-muted">
            <History className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-tw-ink">No confirmed scan records</p>
          <p className="text-xs text-tw-ink-muted max-w-md mx-auto">
            Validation logs remain empty until the live QR validation API returns confirmed
            check-in responses.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export function SettingsPage() {
  const { currentUser, changeOwnPassword, logout } = useAppSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const [changePwOpen, setChangePwOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [pwFeedback, setPwFeedback] = useState<{ tone: 'info' | 'success' | 'error'; text: string } | null>(null)
  const [pwSaving, setPwSaving] = useState(false)

  useEffect(() => {
    if (searchParams.get('action') === 'change-password') {
      setPwFeedback(null)
      setChangePwOpen(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  if (!currentUser) return null

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText('support@ticketwale.live')
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pwForm.current || pwForm.next.length < 8 || pwForm.next !== pwForm.confirm) {
      setPwFeedback({
        tone: 'error',
        text: 'Enter your current password and ensure new passwords match (minimum 8 characters).',
      })
      return
    }
    setPwSaving(true)
    const res = await changeOwnPassword(pwForm.current, pwForm.next)
    setPwSaving(false)
    if (!res.ok) {
      setPwFeedback({ tone: 'error', text: res.error ?? 'Failed to update password.' })
      return
    }
    setPwForm({ current: '', next: '', confirm: '' })
    setPwFeedback({
      tone: 'success',
      text: res.message ?? 'Password updated and persisted.',
    })
  }

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Settings</h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Profile details, account security, and session preferences.
        </p>
      </div>

      {currentUser.mustChangePassword && (
        <StateBanner
          tone="warning"
          title="Default development password active"
          description="Change your initial demo password before deploying or using this account in production."
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setPwFeedback(null)
                setChangePwOpen(true)
              }}
            >
              Change password
            </Button>
          }
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-5">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-tw-border bg-tw-canvas text-sm font-bold text-tw-ink">
                {getInitials(currentUser.name)}
              </div>
              <div>
                <p className="text-base font-bold text-tw-ink">{currentUser.name}</p>
                <p className="text-xs text-tw-ink-muted">{currentUser.email}</p>
                {currentUser.phone ? (
                  <p className="text-xs text-tw-ink-muted">{currentUser.phone}</p>
                ) : null}
              </div>
            </div>
            <div className="rounded-xl bg-tw-lime py-2 text-center text-xs font-extrabold uppercase tracking-wider text-tw-ink">
              {ROLE_LABELS[currentUser.role]}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          <Card className="divide-y divide-tw-border overflow-hidden">
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-tw-ink hover:bg-tw-canvas"
            >
              <span className="flex items-center gap-3">
                <Trash2 className="h-4 w-4 text-tw-ink-muted" />
                Delete account
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPwFeedback(null)
                setChangePwOpen(true)
              }}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-tw-ink hover:bg-tw-canvas"
            >
              <span className="flex items-center gap-3">
                <KeyRound className="h-4 w-4 text-tw-ink-muted" />
                Change Password
              </span>
            </button>
            <div className="flex items-center justify-between px-5 py-4 text-sm">
              <span className="font-medium text-tw-ink">App version</span>
              <span className="font-mono text-xs text-tw-ink-muted">1.0.3(14)</span>
            </div>
          </Card>

          <Button
            variant="secondary"
            className="w-full text-red-700 hover:bg-red-50 hover:text-red-800"
            onClick={logout}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>

      {/* Change Password Modal */}
      <Dialog open={changePwOpen} onOpenChange={setChangePwOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>CHANGE PASSWORD</DialogTitle>
            <DialogDescription>Update your account credentials.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangePw} className="mt-4 space-y-3">
            {pwFeedback ? <StateBanner tone={pwFeedback.tone} title={pwFeedback.text} /> : null}
            <div>
              <Label>Current Password</Label>
              <Input
                type="password"
                value={pwForm.current}
                onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))}
              />
            </div>
            <div>
              <Label>New Password</Label>
              <Input
                type="password"
                value={pwForm.next}
                onChange={(e) => setPwForm((p) => ({ ...p, next: e.target.value }))}
              />
            </div>
            <div>
              <Label>Confirm Password</Label>
              <Input
                type="password"
                value={pwForm.confirm}
                onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
              />
            </div>
            <Button type="submit" className="w-full" disabled={pwSaving}>
              {pwSaving ? 'Updating...' : 'Change password'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Request Account Deletion Modal */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>REQUEST ACCOUNT DELETION</DialogTitle>
            <DialogDescription>How it works</DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Account deletion is handled by our support team. Send us an email to request
                deletion of your Ticketwale account.
              </span>
            </div>
            <div className="rounded-xl border border-tw-border bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-tw-ink-muted">Support email</p>
                  <p className="font-mono text-sm font-semibold text-tw-ink">
                    support@ticketwale.live
                  </p>
                </div>
                <Button variant="secondary" size="icon" onClick={handleCopy}>
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <Button asChild className="w-full">
                <a
                  href={`mailto:support@ticketwale.live?subject=${encodeURIComponent(
                    'Ticketwale Account Deletion Request'
                  )}`}
                >
                  <Mail className="h-4 w-4" />
                  Compose deletion request
                </a>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
