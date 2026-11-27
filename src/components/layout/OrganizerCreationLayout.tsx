import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, X } from 'lucide-react'
import { TicketwaleMark } from '@/components/TicketwaleBrand'
import { CreationProgress, type CreationStep } from '@/components/creation/CreationProgress'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface OrganizerCreationLayoutProps {
  title: string
  subtitle?: string
  backLabel: string
  backTo: string
  activeStepIndex: number
  steps?: CreationStep[]
  allowForwardNavigation?: boolean
  onSelectStep?: (step: CreationStep, index: number) => void
  hasUnsavedChanges?: boolean
  headerActions?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
}

export function OrganizerCreationLayout({
  title,
  subtitle,
  backLabel,
  backTo,
  activeStepIndex,
  steps,
  allowForwardNavigation = false,
  onSelectStep,
  hasUnsavedChanges = false,
  headerActions,
  footer,
  children,
}: OrganizerCreationLayoutProps) {
  const navigate = useNavigate()
  const [confirmExitTo, setConfirmExitTo] = useState<string | null>(null)

  const handleRequestLeave = (targetRoute: string) => {
    if (hasUnsavedChanges) {
      setConfirmExitTo(targetRoute)
      return
    }
    navigate(targetRoute)
  }

  return (
    <div className="flex min-h-dvh w-full flex-col bg-tw-canvas text-tw-ink">
      {/* Focused Creation Header — No Management Sidebar */}
      <header className="sticky top-0 z-30 border-b border-tw-border bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-[60px] max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:flex-nowrap sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => handleRequestLeave('/events')}
              className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal shrink-0"
              title="Ticketwale Events"
            >
              <TicketwaleMark className="h-7.5 w-7.5" />
              <span className="hidden sm:inline font-display text-sm font-extrabold italic tracking-tight text-tw-ink">
                TICKETWALE
              </span>
            </button>

            <div className="h-4 w-px bg-tw-border shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => handleRequestLeave(backTo)}
              className="inline-flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-tw-ink-muted hover:bg-tw-canvas hover:text-tw-ink transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{backLabel}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleRequestLeave(backTo)}
              className="text-xs text-tw-ink-muted"
            >
              <X className="h-3.5 w-3.5" />
              Exit
            </Button>
          </div>
        </div>

        {/* Dedicated Creation Progress Stepper Bar */}
        <div className="border-t border-tw-border bg-white px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">
            <CreationProgress
              steps={steps}
              allowForwardNavigation={allowForwardNavigation}
              activeStepIndex={activeStepIndex}
              onSelectStep={onSelectStep}
            />
          </div>
        </div>
      </header>

      {/* Main Centered Distraction-Free Form Workspace */}
      <main className="flex-1 px-4 py-7 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-4xl space-y-7">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[28px]">{title}</h1>
            {subtitle ? <p className="text-sm text-tw-ink-muted">{subtitle}</p> : null}
          </div>

          {children}
        </div>
      </main>

      {/* Accessible Sticky Bottom Action Footer */}
      {footer ? (
        <footer className="sticky bottom-0 z-20 border-t border-tw-border bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            {footer}
          </div>
        </footer>
      ) : null}

      {/* Unsaved Changes Confirmation */}
      <Dialog
        open={Boolean(confirmExitTo)}
        onOpenChange={(open) => {
          if (!open) setConfirmExitTo(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard unsaved changes?</DialogTitle>
            <DialogDescription>
              You have unsaved edits in this creation flow.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Leaving now will exit the creation workspace without saving your latest edits.
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmExitTo(null)}>
                Continue Editing
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  const dest = confirmExitTo || backTo
                  setConfirmExitTo(null)
                  navigate(dest)
                }}
              >
                Leave Page
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
