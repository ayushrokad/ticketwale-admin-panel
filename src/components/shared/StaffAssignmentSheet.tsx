import { useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Search, UserPlus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { StateBanner } from '@/components/shared/StateBanner'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule } from '@/lib/permissions'

const PAGE_SIZE = 5

interface StaffAssignmentSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'assign-staff-to-event' | 'assign-event-to-staff'
  eventId?: string
  staffId?: string
  onCompleted?: () => void
}

/**
 * Reusable Gate Staff assignment sheet (Task 19) shared between EventDetails and TeamPage.
 * Supports Organizer, Admin, and Sub Admin per reconciled Figma permissions, prevents duplicate
 * assignments, and supports pagination & search over eligible targets.
 */
export function StaffAssignmentSheet({
  open,
  onOpenChange,
  mode,
  eventId,
  staffId,
  onCompleted,
}: StaffAssignmentSheetProps) {
  const { currentUser, events, teamMembers, assignGateStaffToEvent } = useAppSession()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [submittingId, setSubmittingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  )

  const targetEvent = eventId ? events.find((e) => e.id === eventId) : undefined
  const targetMember = staffId ? teamMembers.find((m) => m.id === staffId) : undefined

  const eligibleStaff = useMemo(() => {
    const q = search.trim().toLowerCase()
    return teamMembers.filter((m) => {
      if (m.role !== 'GATE_STAFF') return false
      if (!q) return true
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      )
    })
  }, [teamMembers, search])

  const eligibleEvents = useMemo(() => {
    const q = search.trim().toLowerCase()
    return events.filter((e) => {
      if (!q) return true
      return e.name.toLowerCase().includes(q) || e.city.toLowerCase().includes(q)
    })
  }, [events, search])

  if (!currentUser || !canAccessModule(currentUser.role, 'assign_gate_staff')) {
    return null
  }

  const totalItems = mode === 'assign-staff-to-event' ? eligibleStaff.length : eligibleEvents.length
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const sliceStart = (safePage - 1) * PAGE_SIZE
  const staffPage = eligibleStaff.slice(sliceStart, sliceStart + PAGE_SIZE)
  const eventPage = eligibleEvents.slice(sliceStart, sliceStart + PAGE_SIZE)

  const handleAssign = async (mId: string, eId: string) => {
    setFeedback(null)
    setSubmittingId(`${mId}-${eId}`)
    const res = await assignGateStaffToEvent(mId, eId)
    setSubmittingId(null)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Failed to assign Gate Staff.' })
      return
    }
    setFeedback({ tone: 'success', text: 'Gate Staff assignment saved and synced.' })
    onCompleted?.()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === 'assign-staff-to-event'
              ? `Assign Staff — ${targetEvent?.name ?? 'Event'}`
              : `Assign Events — ${targetMember?.name ?? 'Gate Staff'}`}
          </DialogTitle>
          <DialogDescription>
            {mode === 'assign-staff-to-event'
              ? 'Select eligible Gate Staff members to authorize venue scanning for this event.'
              : 'Select events to authorize gate entry scanning for this Gate Staff account.'}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          {feedback && <StateBanner tone={feedback.tone} title={feedback.text} />}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
            <Input
              placeholder={
                mode === 'assign-staff-to-event'
                  ? 'Search eligible Gate Staff by name or email...'
                  : 'Search events by title or city...'
              }
              className="pl-10"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>

          <div className="space-y-2">
            {totalItems === 0 ? (
              <p className="py-6 text-center text-xs text-tw-ink-muted">
                No matching records found.
              </p>
            ) : mode === 'assign-staff-to-event' && targetEvent ? (
              staffPage.map((staff) => {
                const assigned = targetEvent.assignedGateStaffIds.includes(staff.id)
                const busy = submittingId === `${staff.id}-${targetEvent.id}`
                return (
                  <div
                    key={staff.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-tw-border bg-tw-canvas px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-tw-ink truncate">{staff.name}</p>
                      <p className="text-tw-ink-muted truncate">{staff.email}</p>
                    </div>
                    {assigned ? (
                      <Badge variant="published">
                        <Check className="h-3 w-3" />
                        Assigned
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleAssign(staff.id, targetEvent.id)}
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {busy ? 'Saving...' : 'Assign'}
                      </Button>
                    )}
                  </div>
                )
              })
            ) : targetMember ? (
              eventPage.map((evt) => {
                const assigned = targetMember.assignedEventIds.includes(evt.id)
                const busy = submittingId === `${targetMember.id}-${evt.id}`
                return (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-tw-border bg-tw-canvas px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-tw-ink truncate">{evt.name}</p>
                      <p className="text-tw-ink-muted truncate">
                        {evt.venueName}, {evt.city}
                      </p>
                    </div>
                    {assigned ? (
                      <Badge variant="published">
                        <Check className="h-3 w-3" />
                        Assigned
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleAssign(targetMember.id, evt.id)}
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        {busy ? 'Saving...' : 'Assign'}
                      </Button>
                    )}
                  </div>
                )
              })
            ) : null}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-1 text-xs text-tw-ink-muted">
              <span>
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
