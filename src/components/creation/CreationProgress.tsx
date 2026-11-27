import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface CreationStep {
  id: string
  label: string
}

export const EVENT_CREATION_STEPS: CreationStep[] = [
  { id: 'basic', label: 'Basic Information' },
  { id: 'schedule', label: 'Event Schedule' },
  { id: 'venue', label: 'Venue Details' },
  { id: 'refund', label: 'Refund Policy' },
  { id: 'zones', label: 'Zones & Tickets' },
]

interface CreationProgressProps {
  steps?: CreationStep[]
  activeStepIndex: number
  onSelectStep?: (step: CreationStep, index: number) => void
  allowForwardNavigation?: boolean
}

export function CreationProgress({
  steps = EVENT_CREATION_STEPS,
  activeStepIndex,
  onSelectStep,
  allowForwardNavigation = false,
}: CreationProgressProps) {
  return (
    <nav aria-label="Creation progress" className="w-full">
      {/* Desktop / Tablet horizontal stepper */}
      <ol className="hidden md:flex items-center justify-between gap-2">
        {steps.map((step, index) => {
          const isCompleted = index < activeStepIndex
          const isCurrent = index === activeStepIndex
          const clickable = Boolean(
            onSelectStep && (allowForwardNavigation || index <= activeStepIndex)
          )

          return (
            <li key={step.id} className="flex flex-1 items-center gap-2 last:flex-none">
              <button
                type="button"
                disabled={!clickable}
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => clickable && onSelectStep?.(step, index)}
                className={cn(
                  'group flex items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal',
                  clickable ? 'cursor-pointer hover:bg-tw-canvas' : 'cursor-default'
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors',
                    isCompleted
                      ? 'bg-tw-lime text-tw-ink'
                      : isCurrent
                        ? 'bg-tw-charcoal text-white ring-4 ring-tw-lime-soft'
                        : 'border border-tw-border-strong bg-white text-tw-ink-muted'
                  )}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : index + 1}
                </span>
                <span
                  className={cn(
                    'text-xs whitespace-nowrap',
                    isCurrent
                      ? 'font-bold text-tw-ink'
                      : isCompleted
                        ? 'font-semibold text-tw-ink'
                        : 'font-medium text-tw-ink-muted'
                  )}
                >
                  {step.label}
                </span>
              </button>

              {index < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={cn(
                    'h-[2px] flex-1 rounded-full transition-colors',
                    isCompleted ? 'bg-tw-lime' : 'bg-tw-border'
                  )}
                />
              )}
            </li>
          )
        })}
      </ol>

      {/* Mobile compact stepper */}
      <div className="flex md:hidden items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-tw-charcoal text-[11px] font-bold text-white">
            {activeStepIndex + 1}
          </span>
          <span className="text-xs font-bold text-tw-ink">
            {steps[activeStepIndex]?.label}
          </span>
        </div>
        <span className="tw-tabular text-[11px] font-semibold text-tw-ink-muted">
          Step {activeStepIndex + 1} of {steps.length}
        </span>
      </div>
    </nav>
  )
}
