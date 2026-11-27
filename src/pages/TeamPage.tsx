import React, { useMemo, useState } from 'react'
import {
  CalendarPlus,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/controls'
import { useAppSession } from '@/context/AppSessionContext'
import {
  canAccessModule,
  canManageMember,
  getAllowedTeamTabs,
  getCreatableMemberRoles,
  ROLE_LABELS,
} from '@/lib/permissions'
import { cn, getInitials } from '@/lib/utils'
import type { TeamMember } from '@/types/ticketwale'

const ROLE_GROUP_LABELS: Record<TeamMember['role'], string> = {
  ADMIN: 'ADMINS',
  SUB_ADMIN: 'SUB - ADMINS',
  GATE_STAFF: 'GATE STAFF',
}

export function TeamPage() {
  const {
    currentUser,
    teamMembers,
    events,
    createMember,
    updateMemberPassword,
    deleteMember,
    assignGateStaffToEvent,
    removeGateStaffFromEvent,
  } = useAppSession()

  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState<'ALL' | TeamMember['role']>('ALL')
  const [addOpen, setAddOpen] = useState(false)
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  )

  // Add Member Form State
  const creatableRoles = currentUser ? getCreatableMemberRoles(currentUser.role) : []
  const [newRole, setNewRole] = useState<TeamMember['role']>(creatableRoles[0] ?? 'GATE_STAFF')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [showConfirmPass, setShowConfirmPass] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Member Detail Modal Actions
  const [subPassword, setSubPassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [assignEventId, setAssignEventId] = useState('')
  const [detailFeedback, setDetailFeedback] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const allowedTabs = currentUser ? getAllowedTeamTabs(currentUser.role) : []
  const hasMultipleTabs = allowedTabs.length > 1
  const effectiveTab = allowedTabs.includes(activeTab) ? activeTab : allowedTabs[0] ?? 'ALL'

  const visibleMembers = useMemo(() => {
    const allowedSet = new Set(creatableRoles)
    const q = searchQuery.trim().toLowerCase()
    return teamMembers.filter((m) => {
      if (!allowedSet.has(m.role)) return false
      if (effectiveTab !== 'ALL' && m.role !== effectiveTab) return false
      if (!q) return true
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      )
    })
  }, [teamMembers, creatableRoles, effectiveTab, searchQuery])

  const groupedMembers = useMemo(() => {
    const groups: Array<{ role: TeamMember['role']; label: string; items: TeamMember[] }> = []
    const order: TeamMember['role'][] = ['ADMIN', 'SUB_ADMIN', 'GATE_STAFF']
    for (const r of order) {
      const items = visibleMembers.filter((m) => m.role === r)
      if (items.length > 0) {
        groups.push({ role: r, label: ROLE_GROUP_LABELS[r], items })
      }
    }
    return groups
  }, [visibleMembers])

  if (!currentUser || !canAccessModule(currentUser.role, 'team')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Gate Staff accounts do not have permission to access Team Management."
      />
    )
  }

  const selectedMember = teamMembers.find((m) => m.id === selectedMemberId) ?? null

  const openAddDialog = () => {
    setNewRole(creatableRoles[0] ?? 'GATE_STAFF')
    setFullName('')
    setEmail('')
    setPhone('')
    setPassword('')
    setConfirmPassword('')
    setFormError(null)
    setAddOpen(true)
  }

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setFormError('Full name, email address, and phone number are required.')
      return
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    const res = await createMember({
      role: currentUser.role === 'SUB_ADMIN' ? 'GATE_STAFF' : newRole,
      name: fullName,
      email,
      phone,
      password,
    })
    setSubmitting(false)

    if (!res.ok) {
      setFormError(res.error ?? 'Could not create team member.')
      return
    }

    setAddOpen(false)
    setFeedback({
      tone: 'success',
      text: `${res.member?.name} (${ROLE_LABELS[res.member?.role ?? 'GATE_STAFF']}) added and list refreshed.`,
    })
  }

  const openMemberDetail = (member: TeamMember) => {
    setSelectedMemberId(member.id)
    setSubPassword('')
    setDeletePassword('')
    setAssignEventId('')
    setDetailFeedback(null)
  }

  const handleAssignEvent = async () => {
    if (!selectedMember || !assignEventId) return
    setSubmitting(true)
    const res = await assignGateStaffToEvent(selectedMember.id, assignEventId)
    setSubmitting(false)
    if (!res.ok) {
      setDetailFeedback({ tone: 'error', text: res.error ?? 'Assignment failed.' })
      return
    }
    setAssignEventId('')
    setDetailFeedback({ tone: 'success', text: 'Gate Staff assigned to event.' })
  }

  const handleRemoveAssignment = async (eventId: string) => {
    if (!selectedMember) return
    setSubmitting(true)
    const res = await removeGateStaffFromEvent(selectedMember.id, eventId)
    setSubmitting(false)
    if (!res.ok) {
      setDetailFeedback({ tone: 'error', text: res.error ?? 'Removal failed.' })
      return
    }
    setDetailFeedback({ tone: 'success', text: 'Event assignment removed.' })
  }

  const handleUpdateSubPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMember) return
    setSubmitting(true)
    const res = await updateMemberPassword(selectedMember.id, subPassword)
    setSubmitting(false)
    if (!res.ok) {
      setDetailFeedback({ tone: 'error', text: res.error ?? 'Unable to update password.' })
      return
    }
    setSubPassword('')
    setDetailFeedback({ tone: 'success', text: 'Subordinate password updated.' })
  }

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMember) return
    setSubmitting(true)
    const res = await deleteMember(selectedMember.id, deletePassword)
    setSubmitting(false)
    if (!res.ok) {
      setDetailFeedback({ tone: 'error', text: res.error ?? 'Unable to delete account.' })
      return
    }
    setSelectedMemberId(null)
    setFeedback({
      tone: 'success',
      text: `${selectedMember.name}'s account was deleted and the member list refreshed.`,
    })
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Team Members</h1>
          <p className="mt-1 text-sm text-tw-ink-muted">
            {currentUser.role === 'ORGANIZER'
              ? 'Manage Admins, Sub Admins, and Gate Staff across your organization.'
              : currentUser.role === 'ADMIN'
                ? 'Manage Sub Admins and Gate Staff accounts.'
                : 'Coordinate and onboard Gate Staff accounts for entry scanning.'}
          </p>
        </div>

        <Button onClick={openAddDialog}>
          <UserPlus className="h-4 w-4" />
          Add Member
        </Button>
      </div>

      {feedback ? (
        <StateBanner
          tone={feedback.tone}
          title={feedback.text}
          action={
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          }
        />
      ) : null}

      {/* Search + Role Filter Tabs */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
          <Input
            placeholder="Search by name, email, or phone"
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search team members"
          />
        </div>

        {hasMultipleTabs ? (
          <Tabs
            value={effectiveTab}
            onValueChange={(v) => setActiveTab(v as 'ALL' | TeamMember['role'])}
          >
            <TabsList>
              {allowedTabs.map((tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {tab === 'ALL' ? 'All' : ROLE_LABELS[tab]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        ) : (
          <Badge variant="neutral">Gate Staff Only Scope</Badge>
        )}
      </div>

      {/* Grouped Member List */}
      {groupedMembers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tw-canvas text-tw-ink-muted">
              <Users className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-tw-ink">No team members found</p>
              <p className="text-xs text-tw-ink-muted">
                {searchQuery
                  ? 'Try adjusting your search query or role tab filter.'
                  : 'Use "Add Member" to create a permitted subordinate account.'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {groupedMembers.map((group) => (
            <section key={group.role} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-extrabold tracking-wider text-tw-ink uppercase">
                  {group.label}
                </h2>
                <span className="tw-tabular text-xs font-semibold text-tw-ink-muted">
                  {group.items.length}
                </span>
              </div>

              <Card className="overflow-hidden">
                <div className="divide-y divide-tw-border">
                  {group.items.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => openMemberDetail(member)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-tw-canvas/70"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-tw-border bg-tw-canvas text-xs font-bold text-tw-ink">
                          {getInitials(member.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-tw-ink">
                            {member.name}
                          </p>
                          <p className="truncate text-xs text-tw-ink-muted">{member.email}</p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        {member.role === 'GATE_STAFF' ? (
                          <Badge variant="neutral" className="hidden sm:inline-flex tw-tabular">
                            {member.assignedEventIds.length} Events
                          </Badge>
                        ) : null}
                        <Badge variant="lime" className="hidden md:inline-flex">
                          {ROLE_LABELS[member.role]}
                        </Badge>
                        <ChevronRight className="h-4 w-4 text-tw-ink-muted" />
                      </div>
                    </button>
                  ))}
                </div>
              </Card>
            </section>
          ))}
        </div>
      )}

      {/* ADD MEMBER Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Member</DialogTitle>
            <DialogDescription>
              Create an account within your permitted role hierarchy.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateMember} className="mt-4 space-y-4">
            {formError ? <StateBanner tone="error" title={formError} /> : null}

            {/* Role Selector (hidden for Sub Admin, since Sub Admin creates Gate Staff only) */}
            {creatableRoles.length > 1 ? (
              <div>
                <Label>Member Role</Label>
                <div className="space-y-2">
                  {creatableRoles.map((r) => (
                    <label
                      key={r}
                      className={cn(
                        'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-medium cursor-pointer transition-colors',
                        newRole === r
                          ? 'border-tw-charcoal bg-white text-tw-ink'
                          : 'border-tw-border bg-white/70 text-tw-ink-muted hover:bg-white'
                      )}
                    >
                      <span>{ROLE_LABELS[r]}</span>
                      <input
                        type="radio"
                        name="member-role"
                        checked={newRole === r}
                        onChange={() => setNewRole(r)}
                        className="h-4 w-4 accent-neutral-900"
                      />
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-tw-lime-border bg-tw-lime-soft/50 px-3.5 py-2.5 text-xs font-semibold text-tw-lime-ink">
                Sub Admin accounts create Gate Staff members directly.
              </div>
            )}

            <div>
              <Label htmlFor="member-name">Full name</Label>
              <Input
                id="member-name"
                placeholder="Enter member name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="member-email">Email address</Label>
              <Input
                id="member-email"
                type="email"
                placeholder="Enter email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="member-phone">Phone number</Label>
              <div className="flex gap-2">
                <div className="flex h-10 items-center rounded-xl border border-tw-border bg-white px-3 text-xs font-semibold text-tw-ink">
                  +91
                </div>
                <Input
                  id="member-phone"
                  placeholder="Enter phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="border-t border-tw-border pt-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-tw-ink-muted">Set Password</p>
              <div>
                <Label htmlFor="member-password">Password</Label>
                <div className="relative">
                  <Input
                    id="member-password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Enter password"
                    className="pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-3 top-2.5 text-tw-ink-muted hover:text-tw-ink"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="member-confirm-password">Confirm Password</Label>
                <div className="relative">
                  <Input
                    id="member-confirm-password"
                    type={showConfirmPass ? 'text' : 'password'}
                    placeholder="Enter confirm password"
                    className="pr-10"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass((p) => !p)}
                    className="absolute right-3 top-2.5 text-tw-ink-muted hover:text-tw-ink"
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              <Plus className="h-4 w-4" />
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Member Details, Gate Staff Event Assignments & Password-Confirmed Delete */}
      <Dialog
        open={Boolean(selectedMember)}
        onOpenChange={(open) => {
          if (!open) setSelectedMemberId(null)
        }}
      >
        <DialogContent className="max-w-xl">
          {selectedMember ? (
            <>
              <DialogHeader>
                <DialogTitle>{selectedMember.name}</DialogTitle>
                <DialogDescription>
                  {selectedMember.email} &bull; {selectedMember.phone}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4 space-y-5">
                <div className="flex items-center justify-between rounded-xl border border-tw-border bg-white p-3.5">
                  <span className="text-xs font-semibold text-tw-ink-muted">Assigned Role</span>
                  <Badge variant="lime">{ROLE_LABELS[selectedMember.role]}</Badge>
                </div>

                {detailFeedback ? (
                  <StateBanner tone={detailFeedback.tone} title={detailFeedback.text} />
                ) : null}

                {/* Bidirectional Gate Staff Assignment (Organizer & Admin) */}
                {selectedMember.role === 'GATE_STAFF' &&
                canAccessModule(currentUser.role, 'assign_gate_staff') ? (
                  <div className="rounded-2xl border border-tw-border bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wide text-tw-ink">
                        Assigned Events ({selectedMember.assignedEventIds.length})
                      </p>
                      <span className="text-[11px] text-tw-ink-muted">
                        Duplicates prevented
                      </span>
                    </div>

                    {selectedMember.assignedEventIds.length === 0 ? (
                      <p className="text-xs text-tw-ink-muted">
                        No events assigned to this Gate Staff member yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {selectedMember.assignedEventIds.map((evtId) => {
                          const evt = events.find((e) => e.id === evtId)
                          return (
                            <div
                              key={evtId}
                              className="flex items-center justify-between rounded-xl border border-tw-border bg-tw-canvas px-3 py-2"
                            >
                              <span className="text-xs font-semibold text-tw-ink">
                                {evt?.name ?? evtId}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveAssignment(evtId)}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                              >
                                <X className="h-3.5 w-3.5" />
                                Remove
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <select
                        value={assignEventId}
                        onChange={(e) => setAssignEventId(e.target.value)}
                        className="h-9 flex-1 rounded-xl border border-tw-border bg-white px-3 text-xs text-tw-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-lime"
                        aria-label="Select event to assign"
                      >
                        <option value="">Select an event to assign...</option>
                        {events
                          .filter((e) => !selectedMember.assignedEventIds.includes(e.id))
                          .map((evt) => (
                            <option key={evt.id} value={evt.id}>
                              {evt.name}
                            </option>
                          ))}
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        disabled={!assignEventId}
                        onClick={handleAssignEvent}
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        Assign
                      </Button>
                    </div>
                  </div>
                ) : null}

                {/* Change Subordinate Password */}
                {canManageMember(currentUser.role, selectedMember.role) ? (
                  <form
                    onSubmit={handleUpdateSubPassword}
                    className="rounded-2xl border border-tw-border bg-white p-4 space-y-3"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-tw-ink">
                      <KeyRound className="h-3.5 w-3.5" />
                      Change Subordinate Password
                    </div>
                    <div className="flex gap-2">
                      <Input
                        type="password"
                        placeholder="New password (min 6 chars)"
                        value={subPassword}
                        onChange={(e) => setSubPassword(e.target.value)}
                      />
                      <Button type="submit" variant="secondary">
                        Update
                      </Button>
                    </div>
                  </form>
                ) : null}

                {/* Delete Member with Mandatory Password Confirmation */}
                {canManageMember(currentUser.role, selectedMember.role) ? (
                  <form
                    onSubmit={handleDeleteAccount}
                    className="rounded-2xl border border-red-200 bg-red-50/60 p-4 space-y-3"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-red-800">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Delete Account (Password Confirmation Required)
                    </div>
                    <p className="text-xs text-red-900/80">
                      Enter your own password to confirm deleting {selectedMember.name}&apos;s
                      account and removing event assignments.
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        type="password"
                        placeholder="Confirm your password"
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                      />
                      <Button type="submit" variant="destructive">
                        <Trash2 className="h-4 w-4" />
                        Delete Account
                      </Button>
                    </div>
                  </form>
                ) : null}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
