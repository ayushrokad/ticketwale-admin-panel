import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, Check, Copy, KeyRound, LogOut, Mail, Pencil, Trash2 } from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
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
import { useAppSession } from '@/context/AppSessionContext'
import { ROLE_LABELS } from '@/lib/permissions'
import { ticketwaleApi } from '@/services/ticketwaleApi'
import { getInitials } from '@/lib/utils'

export function SettingsPage() {
  const { currentUser, backendConfigured, changeOwnPassword, updateOwnProfile, logout } =
    useAppSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const [changePwOpen, setChangePwOpen] = useState(false)
  const [editProfileOpen, setEditProfileOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [pwFeedback, setPwFeedback] = useState<{
    tone: 'info' | 'success' | 'error'
    text: string
  } | null>(null)
  const [pwSaving, setPwSaving] = useState(false)
  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name ?? '',
    phone: currentUser?.phone ?? '',
  })
  const [profileFeedback, setProfileFeedback] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  const [profileSaving, setProfileSaving] = useState(false)
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null)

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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileFeedback(null)
    setProfileSaving(true)
    const res = await updateOwnProfile(profileForm)
    setProfileSaving(false)
    if (!res.ok) {
      setProfileFeedback({ tone: 'error', text: res.error ?? 'Failed to save profile.' })
      return
    }
    setProfileFeedback({ tone: 'success', text: 'Profile updated successfully.' })
  }

  const handleRequestDeletionApi = async () => {
    if (!backendConfigured) return
    try {
      const res = await ticketwaleApi.profile.requestDeletion(
        'User requested account deletion from Settings.'
      )
      setDeleteNotice(res.message)
    } catch (err) {
      setDeleteNotice(err instanceof Error ? err.message : 'Unable to submit server request.')
    }
  }

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Settings</h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Account security, password updates, and session controls.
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
            <div className="flex items-start justify-between gap-3">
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
              <Button
                variant="secondary"
                size="icon"
                aria-label="Edit profile"
                onClick={() => {
                  setProfileForm({ name: currentUser.name, phone: currentUser.phone })
                  setProfileFeedback(null)
                  setEditProfileOpen(true)
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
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
            onClick={() => void logout()}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Dialog open={editProfileOpen} onOpenChange={setEditProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>Update your account display name and contact phone.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
            {profileFeedback && <StateBanner tone={profileFeedback.tone} title={profileFeedback.text} />}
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
              <Button type="button" variant="secondary" onClick={() => setEditProfileOpen(false)}>
                Close
              </Button>
              <Button type="submit" disabled={profileSaving}>
                {profileSaving ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Change Password Modal */}
      <Dialog open={changePwOpen} onOpenChange={setChangePwOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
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
            <DialogTitle>Request Account Deletion</DialogTitle>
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
            {deleteNotice && <StateBanner tone="info" title={deleteNotice} />}
            <div className="rounded-xl border border-tw-border bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-tw-ink-muted">Support email</p>
                  <p className="font-mono text-sm font-semibold text-tw-ink">
                    support@ticketwale.live
                  </p>
                </div>
                <Button variant="secondary" size="icon" onClick={handleCopy}>
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {backendConfigured && (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => void handleRequestDeletionApi()}
                >
                  Submit Deletion Request via API
                </Button>
              )}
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
