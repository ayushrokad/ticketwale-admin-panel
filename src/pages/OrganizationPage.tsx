import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  FileText,
  ImagePlus,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label, Textarea } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule } from '@/lib/permissions'

const MAX_LOGO_BYTES = 8 * 1024 * 1024
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/**
 * Pages 2 & 3 — Organization Setup (/organizations/create) & Existing Organization Details.
 * Automatically looks up an existing organization first:
 * - If found, shows Existing Organization Details with primary Create Event CTA.
 * - If missing, renders the full Set Up Your Organization creation flow with deferred logo upload.
 */
export function OrganizationPage() {
  const navigate = useNavigate()
  const {
    currentUser,
    organization,
    organizationLoading,
    backendConfigured,
    lookupOrganization,
    saveOrganization,
  } = useAppSession()

  const [isEditingExisting, setIsEditingExisting] = useState(false)
  const [name, setName] = useState(organization?.name ?? '')
  const [contactPerson, setContactPerson] = useState(
    organization?.contactPerson ?? currentUser?.name ?? ''
  )
  const [phone, setPhone] = useState(organization?.phone ?? '')
  const [supportEmail, setSupportEmail] = useState(
    organization?.supportEmail ?? currentUser?.email ?? 'support@ticketwale.live'
  )
  const [termsAndConditions, setTermsAndConditions] = useState(
    organization?.termsAndConditions ?? ''
  )
  const [notes, setNotes] = useState(organization?.notes ?? '')
  const [logoUrl, setLogoUrl] = useState(organization?.logoUrl ?? '')
  const [logoFile, setLogoFile] = useState<File | undefined>(undefined)
  const [uploadProgress, setUploadProgress] = useState<number>(0)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'info'
    text: string
  } | null>(null)

  useEffect(() => {
    void lookupOrganization()
    // Initial lookup on screen entry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (organization) {
      setName(organization.name)
      setContactPerson(organization.contactPerson || currentUser?.name || '')
      setPhone(organization.phone || organization.supportPhone || '')
      setSupportEmail(organization.supportEmail || currentUser?.email || 'support@ticketwale.live')
      setTermsAndConditions(organization.termsAndConditions || '')
      setNotes(organization.notes || organization.description || '')
      setLogoUrl(organization.logoUrl || '')
    }
  }, [organization, currentUser?.email, currentUser?.name])

  if (!currentUser || !canAccessModule(currentUser.role, 'organization_setup')) {
    return (
      <StateBanner
        tone="error"
        title="Organizer Access Only"
        description="Organization setup and branding configuration are exclusive to Organizer accounts."
      />
    )
  }

  const handleLogoPick = (file: File | undefined) => {
    if (!file) return
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setFeedback({ tone: 'error', text: 'Logo must be a JPG, PNG, or WebP image.' })
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      setFeedback({ tone: 'error', text: 'Organization logo must be 8 MB or smaller.' })
      return
    }
    setFeedback(null)
    setLogoFile(file)
    setUploadProgress(0)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    if (!name.trim() || !contactPerson.trim() || !phone.trim()) {
      setFeedback({
        tone: 'error',
        text: 'Organization name, contact person, and 10-digit Indian mobile number are required.',
      })
      return
    }
    const cleanDigits = phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '')
    if (!/^[6-9]\d{9}$/.test(cleanDigits)) {
      setFeedback({
        tone: 'error',
        text: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).',
      })
      return
    }
    if (!organization && !logoUrl) {
      setFeedback({
        tone: 'error',
        text: 'Please select a square organization logo before creating your organization.',
      })
      return
    }

    setSaving(true)
    setUploadProgress(logoFile ? 45 : 0)
    const res = await saveOrganization({
      name: name.trim(),
      contactPerson: contactPerson.trim(),
      phone: cleanDigits,
      supportEmail: supportEmail.trim() || currentUser.email,
      termsAndConditions: termsAndConditions.trim(),
      notes: notes.trim(),
      logoFile,
      logoUrl,
    })
    setSaving(false)

    if (!res.ok) {
      setUploadProgress(0)
      setFeedback({ tone: 'error', text: res.error ?? 'Failed to save organization details.' })
      return
    }

    setUploadProgress(logoFile ? 100 : 0)
    setLogoFile(undefined)
    setIsEditingExisting(false)
    setFeedback({
      tone: 'success',
      text: organization
        ? `Organization "${res.organization?.name}" updated.`
        : `Organization "${res.organization?.name}" created cleanly.`,
    })
  }

  if (organizationLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-tw-subtle" />
        <Card className="h-64 animate-pulse bg-white">
          <CardContent className="p-6 space-y-4">
            <div className="h-16 w-16 rounded-2xl bg-tw-subtle" />
            <div className="h-4 w-48 rounded bg-tw-subtle" />
            <div className="h-4 w-72 rounded bg-tw-subtle" />
          </CardContent>
        </Card>
      </div>
    )
  }

  // Page 3: Existing Organization Details
  if (organization && !isEditingExisting) {
    return (
      <div className="w-full space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => navigate('/organizer')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-tw-ink-muted hover:text-tw-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </button>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
                {organization.name}
              </h1>
              <Badge variant="published">{organization.status ?? 'ACTIVE'}</Badge>
              {!backendConfigured && <Badge variant="preview">Local Workspace</Badge>}
            </div>
            <p className="text-sm text-tw-ink-muted">
              Verified organization profile governing all events, zones, and team operations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsEditingExisting(true)}
            >
              <Pencil className="h-4 w-4" />
              Edit Details
            </Button>
            <Button type="button" size="lg" onClick={() => navigate('/events/create')}>
              <Plus className="h-4 w-4" />
              Create Event
            </Button>
          </div>
        </div>

        {feedback && <StateBanner tone={feedback.tone} title={feedback.text} />}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardContent className="p-6 flex flex-col items-center text-center space-y-4">
              <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border border-tw-border bg-tw-canvas">
                {organization.logoUrl ? (
                  <img
                    src={organization.logoUrl}
                    alt={`${organization.name} logo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Building2 className="h-10 w-10 text-tw-ink-muted" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-tw-ink">{organization.name}</p>
                <p className="text-xs text-tw-ink-muted">{organization.supportEmail}</p>
              </div>
              <div className="w-full rounded-xl border border-tw-lime-border bg-tw-lime-soft/50 px-3 py-2 text-xs font-semibold text-tw-lime-ink flex items-center justify-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                Ready for Event Publishing
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader className="border-b border-tw-border">
              <CardTitle>Organization Profile Details</CardTitle>
              <CardDescription>
                Primary point of contact, attendee terms, and internal operational notes.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-5 text-sm">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-tw-border bg-tw-canvas p-4 space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tw-ink-muted">
                    <User className="h-3.5 w-3.5" />
                    Contact Person
                  </span>
                  <p className="font-semibold text-tw-ink">
                    {organization.contactPerson || currentUser.name}
                  </p>
                </div>
                <div className="rounded-xl border border-tw-border bg-tw-canvas p-4 space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tw-ink-muted">
                    <Phone className="h-3.5 w-3.5" />
                    Contact Number
                  </span>
                  <p className="font-mono font-semibold text-tw-ink">
                    {organization.phone || organization.supportPhone || 'Not provided'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-tw-border bg-tw-canvas p-4 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-tw-ink-muted">
                  <FileText className="h-3.5 w-3.5" />
                  Terms &amp; Conditions
                </span>
                <p className="text-xs leading-relaxed text-tw-ink">
                  {organization.termsAndConditions || 'Standard venue entry terms apply.'}
                </p>
              </div>

              {organization.notes && (
                <div className="rounded-xl border border-tw-border bg-tw-canvas p-4 space-y-1">
                  <span className="text-xs font-semibold text-tw-ink-muted">Operational Notes</span>
                  <p className="text-xs text-tw-ink">{organization.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Page 2: Set Up Your Organization Form
  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() =>
              organization ? setIsEditingExisting(false) : navigate('/organizer')
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-tw-ink-muted hover:text-tw-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {organization ? 'Back to Organization Details' : 'Back to Dashboard'}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              {organization ? 'Update Organization' : 'Set Up Your Organization'}
            </h1>
            <Badge variant="lime">Organizer Only</Badge>
          </div>
          <p className="text-sm text-tw-ink-muted">
            Add your organization identity, primary contact details, and square logo before creating
            events.
          </p>
        </div>

        <Button type="button" variant="secondary" onClick={() => void lookupOrganization()}>
          <RefreshCw className="h-4 w-4" />
          Check Existing Organization
        </Button>
      </div>

      {feedback && <StateBanner tone={feedback.tone} title={feedback.text} />}

      <Card>
        <CardHeader className="border-b border-tw-border">
          <CardTitle>Organization Profile &amp; Branding</CardTitle>
          <CardDescription>
            Logo accepts square JPG, PNG, or WebP up to 8 MB. Uploaded safely after organization
            creation.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleCreateOrUpdate} className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-tw-border-strong bg-tw-canvas">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Cropped square logo preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-6 w-6 text-tw-ink-muted" />
                )}
              </div>

              <div className="space-y-2.5 flex-1">
                <p className="text-xs font-semibold text-tw-ink">
                  Organization Logo {organization ? '(Optional update)' : '*'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-tw-border bg-white px-4 text-xs font-semibold text-tw-ink hover:bg-tw-canvas">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Choose Gallery Image
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => handleLogoPick(e.target.files?.[0])}
                    />
                  </label>
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-tw-border bg-white px-4 text-xs font-semibold text-tw-ink hover:bg-tw-canvas">
                    <Camera className="h-3.5 w-3.5" />
                    Capture Photo
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      onChange={(e) => handleLogoPick(e.target.files?.[0])}
                    />
                  </label>
                </div>
                {uploadProgress > 0 && (
                  <div className="space-y-1 max-w-xs">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-tw-subtle">
                      <div
                        className="h-full bg-[#3FB950] transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-tw-ink-muted">Upload progress: {uploadProgress}%</p>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="org-name">Organization name *</Label>
                <Input
                  id="org-name"
                  placeholder="e.g., Ticketwale Operations"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="org-contact">Contact person *</Label>
                <Input
                  id="org-contact"
                  placeholder="Enter full name"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="org-phone">Phone number (10-digit Indian mobile) *</Label>
                <div className="flex gap-2">
                  <div className="flex h-10 items-center rounded-xl border border-tw-border bg-tw-canvas px-3 text-xs font-semibold text-tw-ink">
                    +91
                  </div>
                  <Input
                    id="org-phone"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="org-email">Support email</Label>
                <Input
                  id="org-email"
                  type="email"
                  placeholder="support@ticketwale.live"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="org-terms">Terms &amp; conditions</Label>
              <Textarea
                id="org-terms"
                placeholder="Enter standard venue admission terms and conditions..."
                value={termsAndConditions}
                onChange={(e) => setTermsAndConditions(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="org-notes">Notes</Label>
              <Textarea
                id="org-notes"
                placeholder="Optional internal organization notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              {organization && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsEditingExisting(false)}
                >
                  Cancel
                </Button>
              )}
              <Button type="submit" size="lg" disabled={saving}>
                <CheckCircle2 className="h-4 w-4" />
                {saving
                  ? 'Saving Organization...'
                  : organization
                    ? 'Save Organization'
                    : 'Create Organization'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
