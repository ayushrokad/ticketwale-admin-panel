import { AlertCircle, CheckCircle2, Clock, RefreshCw, ShieldAlert, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { VerifiedTicketPayload } from '@/types/ticketwale'

interface VerificationOutcomeCardProps {
  result: VerifiedTicketPayload
  admitCount: number
  onChangeAdmitCount: (next: number) => void
  confirming: boolean
  onConfirmEntry: () => void
  onScanAnother: () => void
  onRetryNetwork?: () => void
}

/**
 * Page 9 & Page 11 — Reusable Gate Validation Outcome Sheet.
 * Supports VALID, INVALID, ALREADY_USED, WRONG_EVENT, EXPIRED, CANCELLED, and NETWORK_ERROR states.
 * Never renders VALID or Confirm Entry without an authoritative backend response.
 */
export function VerificationOutcomeCard({
  result,
  admitCount,
  onChangeAdmitCount,
  confirming,
  onConfirmEntry,
  onScanAnother,
  onRetryNetwork,
}: VerificationOutcomeCardProps) {
  if (result.status === 'NETWORK_ERROR') {
    return (
      <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
        <div className="flex items-center gap-2 font-bold">
          <AlertCircle className="h-4 w-4 text-amber-700" />
          Connection Error While Verifying Ticket
        </div>
        <p>{result.message || 'Check network connectivity and retry ticket validation.'}</p>
        <div className="flex gap-2">
          {onRetryNetwork && (
            <Button size="sm" onClick={onRetryNetwork}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Validation
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={onScanAnother}>
            Scan Again
          </Button>
        </div>
      </div>
    )
  }

  const isValid = result.status === 'VALID'
  const isAlreadyUsed = result.status === 'ALREADY_USED'
  const isExpired = result.status === 'EXPIRED'
  const isWrongEvent = result.status === 'WRONG_EVENT'

  const bannerTone = isValid
    ? 'border-[#3FB950]/40 bg-[#ECFDF3] text-emerald-950'
    : isAlreadyUsed || isExpired
      ? 'border-amber-300 bg-amber-50 text-amber-950'
      : 'border-red-300 bg-red-50 text-red-950'

  return (
    <div className={`space-y-4 rounded-2xl border p-4 text-xs ${bannerTone}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-sm">
          {isValid ? (
            <CheckCircle2 className="h-4.5 w-4.5 text-[#3FB950]" />
          ) : isAlreadyUsed || isExpired ? (
            <Clock className="h-4.5 w-4.5 text-amber-600" />
          ) : isWrongEvent ? (
            <ShieldAlert className="h-4.5 w-4.5 text-red-600" />
          ) : (
            <XCircle className="h-4.5 w-4.5 text-red-600" />
          )}
          <span>{result.status.replace('_', ' ')}</span>
        </div>
        <span className="font-mono font-bold text-tw-ink">{result.ticketId}</span>
      </div>

      {result.message && <p className="font-medium leading-relaxed">{result.message}</p>}

      {isAlreadyUsed && result.previousCheckInAt && (
        <div className="rounded-xl border border-amber-200 bg-white/80 p-3 text-[11px] space-y-1 text-tw-ink">
          <p className="font-semibold">Previous Check-In Record</p>
          <p>
            Time: {new Date(result.previousCheckInAt).toLocaleString('en-IN')}
            {result.previousOperator ? ` • Operator: ${result.previousOperator}` : ''}
          </p>
        </div>
      )}

      {result.eventName && (
        <div className="rounded-xl border border-tw-border bg-white p-3.5 space-y-2 text-tw-ink">
          <div className="flex justify-between">
            <span className="text-tw-ink-muted">Event</span>
            <span className="font-bold">{result.eventName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-tw-ink-muted">Zone / Category</span>
            <span className="font-semibold">
              {result.zoneName} &bull; {result.categoryName}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-tw-ink-muted">Attendee</span>
            <span className="font-semibold">
              {result.holderName} ({result.holderPhoneMasked})
            </span>
          </div>
          <div className="flex justify-between tw-tabular">
            <span className="text-tw-ink-muted">Allowed / Remaining</span>
            <Badge variant={result.entriesRemaining > 0 ? 'published' : 'neutral'}>
              {result.entriesRemaining} / {result.peopleAllowed}
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-tw-ink-muted">Valid Until</span>
            <span className="font-mono">{new Date(result.validUntil).toLocaleString('en-IN')}</span>
          </div>
        </div>
      )}

      {isValid && result.entriesRemaining > 0 && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between rounded-xl border border-tw-border bg-white px-4 py-2.5 text-tw-ink">
            <span className="font-semibold">Select entry quantity</span>
            <div className="flex items-center gap-2 tw-tabular">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={admitCount <= 1 || confirming}
                onClick={() => onChangeAdmitCount(Math.max(1, admitCount - 1))}
              >
                -
              </Button>
              <span className="w-8 text-center font-bold text-sm">{admitCount}</span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={admitCount >= result.entriesRemaining || confirming}
                onClick={() =>
                  onChangeAdmitCount(Math.min(result.entriesRemaining, admitCount + 1))
                }
              >
                +
              </Button>
            </div>
          </div>
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={confirming}
            onClick={onConfirmEntry}
          >
            {confirming ? 'Confirming Entry...' : `Confirm Entry (${admitCount})`}
          </Button>
        </div>
      )}

      <Button type="button" variant="secondary" className="w-full" onClick={onScanAnother}>
        Scan Another Ticket
      </Button>
    </div>
  )
}
