import React from 'react'
import { RefreshCw } from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { FetchStatus } from '@/context/AppSessionContext'

interface ResourceGuardProps {
  status: FetchStatus
  error: string | null
  onRetry?: () => void
  hasData: boolean
  loadingFallback?: React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
  emptyIcon?: React.ReactNode
  emptyAction?: React.ReactNode
  children: React.ReactNode
}

function DefaultSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading workspace records">
      <div className="h-24 animate-pulse rounded-2xl border border-tw-border bg-tw-surface" />
      <div className="h-56 animate-pulse rounded-2xl border border-tw-border bg-tw-surface" />
    </div>
  )
}

/**
 * Deterministic view state guard: Loading -> Error + Retry -> Empty Onboarding -> Loaded Children.
 * Prevents "Not Found" or false empty screens from flashing during cold backend fetches.
 */
export function ResourceGuard({
  status,
  error,
  onRetry,
  hasData,
  loadingFallback,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  emptyAction,
  children,
}: ResourceGuardProps) {
  if (status === 'loading' && !hasData) {
    return <>{loadingFallback ?? <DefaultSkeleton />}</>
  }

  if (status === 'error' && !hasData) {
    return (
      <StateBanner
        tone="error"
        title="Unable to Load Data"
        description={error ?? 'The server did not respond in time. Please retry.'}
        action={
          onRetry ? (
            <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          ) : undefined
        }
      />
    )
  }

  if (!hasData && emptyTitle) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-3">
          {emptyIcon ? (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-tw-border bg-tw-canvas text-tw-ink">
              {emptyIcon}
            </div>
          ) : null}
          <h2 className="text-base font-bold text-tw-ink">{emptyTitle}</h2>
          {emptyDescription ? (
            <p className="max-w-md text-xs leading-relaxed text-tw-ink-muted">{emptyDescription}</p>
          ) : null}
          {emptyAction ? <div className="pt-1">{emptyAction}</div> : null}
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      {error ? (
        <StateBanner
          tone="error"
          title="Partial Data Load Warning"
          description={error}
          action={
            onRetry ? (
              <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            ) : undefined
          }
          className="mb-4"
        />
      ) : null}
      {children}
    </>
  )
}
