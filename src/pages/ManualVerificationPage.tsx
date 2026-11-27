import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, History, Home, Keyboard, Search } from 'lucide-react'
import { ServiceUnavailableState } from '@/components/shared/ServiceUnavailableState'
import { StateBanner } from '@/components/shared/StateBanner'
import { VerificationOutcomeCard } from '@/components/shared/VerificationOutcomeCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule, getRoleHomeRoute, ROLE_LABELS } from '@/lib/permissions'
import { ticketwaleApi } from '@/services/ticketwaleApi'
import type { ApiPendingResult, VerifiedTicketPayload } from '@/types/ticketwale'

function isServiceUnavailable(
  val: ApiPendingResult | VerifiedTicketPayload | null
): val is ApiPendingResult {
  return Boolean(val && 'status' in val && val.status === 'SERVICE_UNAVAILABLE')
}

/**
 * Page 11 — Dedicated Manual Ticket Verification (/scanner/manual).
 * Submits manual Ticket ID lookup requests to the venue server without creating local valid outcomes.
 */
export function ManualVerificationPage() {
  const navigate = useNavigate()
  const { currentUser, isOnline, retryFetch } = useAppSession()

  const [ticketNumber, setTicketNumber] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [admitCount, setAdmitCount] = useState(1)
  const [result, setResult] = useState<ApiPendingResult | VerifiedTicketPayload | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmSuccess, setConfirmSuccess] = useState<string | null>(null)

  if (!currentUser || !canAccessModule(currentUser.role, 'scanner')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Manual ticket verification is restricted to Sub Admin and Gate Staff accounts."
      />
    )
  }

  const homeRoute = getRoleHomeRoute(currentUser.role)

  const handleVerify = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setFormError(null)
    setConfirmSuccess(null)
    const code = ticketNumber.trim().toUpperCase()
    if (!code || code.length < 4) {
      setFormError('Enter a valid Ticket Number (minimum 4 characters, e.g. TWT_904182).')
      return
    }
    if (!isOnline) {
      setResult({
        ticketId: code,
        eventId: '',
        eventName: '',
        zoneName: '',
        categoryName: '',
        holderName: '',
        holderPhoneMasked: '',
        peopleAllowed: 0,
        entriesRemaining: 0,
        validUntil: new Date().toISOString(),
        status: 'NETWORK_ERROR',
        message: 'Device appears offline. Reconnect before verifying tickets.',
      })
      return
    }

    setSubmitting(true)
    try {
      const res = await ticketwaleApi.scanner.verifyManualTicket(code)
      setResult(res)
      if (!isServiceUnavailable(res)) {
        setAdmitCount(1)
      }
    } catch (err) {
      setResult({
        ticketId: code,
        eventId: '',
        eventName: '',
        zoneName: '',
        categoryName: '',
        holderName: '',
        holderPhoneMasked: '',
        peopleAllowed: 0,
        entriesRemaining: 0,
        validUntil: new Date().toISOString(),
        status: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to reach verification server.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmEntry = async () => {
    if (!result || isServiceUnavailable(result) || result.status !== 'VALID' || confirming) return
    setConfirming(true)
    try {
      const res = await ticketwaleApi.scanner.confirmEntry(result.ticketId, admitCount)
      setConfirmSuccess(`Entry confirmed for ${admitCount} attendee(s). Remaining: ${res.entriesRemaining}.`)
      setResult({
        ...result,
        entriesRemaining: res.entriesRemaining,
        status: res.entriesRemaining === 0 ? 'ALREADY_USED' : 'VALID',
      })
      await retryFetch()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Entry confirmation failed.')
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-xs font-semibold text-tw-ink-muted">
            <button
              type="button"
              onClick={() => navigate('/scanner')}
              className="inline-flex items-center gap-1 hover:text-tw-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to QR Scanner
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => navigate(homeRoute)}
              className="inline-flex items-center gap-1 hover:text-tw-ink"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              Manual Ticket Verification
            </h1>
            <Badge variant="lime">{ROLE_LABELS[currentUser.role]}</Badge>
          </div>
          <p className="text-sm text-tw-ink-muted">
            Verify attendee ticket codes manually when camera scanning is unavailable.
          </p>
        </div>

        <Button variant="secondary" onClick={() => navigate('/scanner/history')}>
          <History className="h-4 w-4" />
          Return to History
        </Button>
      </div>

      {confirmSuccess && <StateBanner tone="success" title={confirmSuccess} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-tw-border">
            <CardTitle className="flex items-center gap-2">
              <Keyboard className="h-4.5 w-4.5" />
              Enter Ticket Number
            </CardTitle>
            <CardDescription>
              Type the pass ID printed on the attendee ticket to query server verification.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleVerify} className="space-y-4">
              {formError && <StateBanner tone="error" title={formError} />}
              <div>
                <Label htmlFor="manual-verify-code">Ticket number *</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
                  <Input
                    id="manual-verify-code"
                    placeholder="e.g., TWT_904182"
                    className="pl-10 font-mono uppercase"
                    value={ticketNumber}
                    onChange={(e) => setTicketNumber(e.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? 'Verifying with Server...' : 'Verify Ticket'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-tw-border">
            <CardTitle>Verification Result</CardTitle>
            <CardDescription>
              Authoritative server response; local confirmations are disabled.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {!result ? (
              <p className="py-10 text-center text-xs text-tw-ink-muted">
                Enter a ticket number on the left to request server verification.
              </p>
            ) : isServiceUnavailable(result) ? (
              <ServiceUnavailableState
                variant="manual_verification"
                customDescription={`${result.message} (Entered ID: ${result.rawPayload ?? ticketNumber})`}
                onBack={() => navigate('/scanner')}
                onRetry={() => void handleVerify()}
              />
            ) : (
              <VerificationOutcomeCard
                result={result}
                admitCount={admitCount}
                onChangeAdmitCount={setAdmitCount}
                confirming={confirming}
                onConfirmEntry={() => void handleConfirmEntry()}
                onScanAnother={() => {
                  setResult(null)
                  setTicketNumber('')
                }}
                onRetryNetwork={() => void handleVerify()}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
