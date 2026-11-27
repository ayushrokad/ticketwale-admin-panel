import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Building2,
  ChevronRight,
  Info,
  KeyRound,
  LogOut,
  MapPin,
  Pencil,
} from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/controls'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { ROLE_LABELS } from '@/lib/permissions'
import { getInitials } from '@/lib/utils'

const PUSH_PREF_KEY = 'ticketwale.prefs.pushNotifications'

/**
 * Page 15 — Dedicated Profile Screen (/profile).
 * Displays avatar, contact details, role badge, organization name, assigned gate badge (staff),
 * role-scoped settings rows (Change Password for Organizer per Figma spec), push preference,
 * Notification Centre navigation, and Logout Confirmation dialog.
 */
export function ProfilePage() {
  const navigate = useNavigate()
  const { currentUser, organization, events, teamMembers, updateOwnProfile, logout } =
    useAppSession()

  const [pushEnabled, setPushEnabled] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(PUSH_PREF_KEY) !== 'false'
    } catch {
      return true
    }
  })
  const [editOpen, setEditOpen] = useState(false)
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name ?? '',
    phone: currentUser?.phone ?? '',
  })
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  )

  if (!currentUser) return null

  const orgDisplay = organization?.name || currentUser.organizationName || 'Ticketwale Operations'
  const isOrganizer = currentUser.role === 'ORGANIZER'
  const isStaff = currentUser.role === 'SUB_ADMIN' || currentUser.role === 'GATE_STAFF'
  const assignedEventsCount = teamMembers
    .filter((m) => m.email.toLowerCase() === currentUser.email.toLowerCase())
    .reduce((acc, m) => acc + m.assignedEventIds.length, 0)

  const handleTogglePush = (checked: boolean) => {
    setPushEnabled(checked)
    try {
      window.localStorage.setItem(PUSH_PREF_KEY, String(checked))
    } catch {
      // Ignore storage error
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    setSavingProfile(true)
    const res = await updateOwnProfile(profileForm)
    setSavingProfile(false)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Unable to update profile.' })
      return
    }
    setEditOpen(false)
    setFeedback({ tone: 'success', text: 'Profile updated successfully.' })
  }

  const handleConfirmLogout = async () => {
    setLoggingOut(true)
    await logout()
    setLoggingOut(false)
    navigate('/login', { replace: true })
  }

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Profile</h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Account identity, assigned operational workspace, and communication preferences.
        </p>
      </div>

      {feedback && <StateBanner tone={feedback.tone} title={feedback.text} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 h-fit">
          <CardContent className="p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4 min-w-0">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-tw-lime-soft border border-tw-lime-border text-base font-bold text-tw-lime-ink">
                  {getInitials(currentUser.name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold text-tw-ink">{currentUser.name}</p>
                  <p className="truncate text-xs text-tw-ink-muted">{currentUser.email}</p>
                  {currentUser.phone && (
                    <p className="truncate text-xs text-tw-ink-muted font-mono">
                      {currentUser.phone}
                    </p>
                  )}
                </div>
              </div>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Edit profile"
                onClick={() => {
                  setProfileForm({ name: currentUser.name, phone: currentUser.phone })
                  setEditOpen(true)
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="rounded-xl bg-tw-lime py-2 text-center text-xs font-extrabold uppercase tracking-wider text-tw-ink">
              {ROLE_LABELS[currentUser.role]}
            </div>

            <div className="space-y-2.5 border-t border-tw-border pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-tw-ink-muted">
                  <Building2 className="h-3.5 w-3.5" />
                  Organization
                </span>
                <span className="font-semibold text-tw-ink">{orgDisplay}</span>
              </div>

              {isStaff && (
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-tw-ink-muted">
                    <MapPin className="h-3.5 w-3.5" />
                    Assigned Gates / Events
                  </span>
                  <Badge variant="neutral">
                    {currentUser.assignedGateName ||
                      `${assignedEventsCount || events.length} Active Gate Scope`}
                  </Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          <Card className="divide-y divide-tw-border overflow-hidden">
            {isOrganizer && (
              <button
                type="button"
                onClick={() => navigate('/settings?action=change-password')}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-tw-ink hover:bg-tw-canvas"
              >
                <span className="flex items-center gap-3">
                  <KeyRound className="h-4 w-4 text-tw-ink-muted" />
                  Change Password
                </span>
                <ChevronRight className="h-4 w-4 text-tw-ink-muted" />
              </button>
            )}

            <div className="flex items-center justify-between px-5 py-4 text-sm">
              <span className="flex items-center gap-3 font-medium text-tw-ink">
                <Bell className="h-4 w-4 text-tw-ink-muted" />
                Push Notification Settings
              </span>
              <Switch
                checked={pushEnabled}
                onCheckedChange={handleTogglePush}
                aria-label="Toggle push notification alerts"
              />
            </div>

            <button
              type="button"
              onClick={() => navigate('/notifications')}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-tw-ink hover:bg-tw-canvas"
            >
              <span className="flex items-center gap-3">
                <Bell className="h-4 w-4 text-tw-ink-muted" />
                Notification Centre
              </span>
              <ChevronRight className="h-4 w-4 text-tw-ink-muted" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-tw-ink hover:bg-tw-canvas"
            >
              <span className="flex items-center gap-3">
                <Info className="h-4 w-4 text-tw-ink-muted" />
                Account Security &amp; About (v1.0.3)
              </span>
              <ChevronRight className="h-4 w-4 text-tw-ink-muted" />
            </button>
          </Card>

          <Button
            variant="destructive"
            size="lg"
            className="w-full"
            onClick={() => setLogoutConfirmOpen(true)}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>Update your display name and phone contact details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
            <div>
              <Label>Full name</Label>
              <Input
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <Label>Phone number</Label>
              <Input
                placeholder="+91 98765 43210"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Logout Confirmation Modal */}
      <Dialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Logout</DialogTitle>
            <DialogDescription>
              Sign out of Ticketwale Management Portal? Local display preferences will remain saved.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={loggingOut}
              onClick={() => setLogoutConfirmOpen(false)}
            >
              Stay Signed In
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={loggingOut}
              onClick={() => void handleConfirmLogout()}
            >
              <LogOut className="h-4 w-4" />
              {loggingOut ? 'Signing Out...' : 'Logout'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
