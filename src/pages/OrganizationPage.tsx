import React, { useEffect, useState } from 'react'
import { Building2, CheckCircle2, ImagePlus, RefreshCw, ShieldCheck } from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label, Textarea } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule } from '@/lib/permissions'

export function OrganizationPage() {
  const { currentUser, organization, backendConfigured, lookupOrganization, saveOrganization } =
    useAppSession()

  const [name, setName] = useState(organization?.name ?? '')
  const [supportEmail, setSupportEmail] = useState(organization?.supportEmail ?? 'support@ticketwale.live')
  const [supportPhone, setSupportPhone] = useState(organization?.supportPhone ?? '')
  const [city, setCity] = useState(organization?.city ?? '')
  const [description, setDescription] = useState(organization?.description ?? '')
  const [logoUrl, setLogoUrl] = useState(organization?.logoUrl ?? '')
  const [saving, setSaving] = useState(false)
  const [lookingUp, setLookingUp] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(
    null
  )

  useEffect(() => {
    if (organization) {
      setName(organization.name)
      setSupportEmail(organization.supportEmail)
      setSupportPhone(organization.supportPhone ?? '')
      setCity(organization.city ?? '')
      setDescription(organization.description ?? '')
      setLogoUrl(organization.logoUrl ?? '')
    }
  }, [organization])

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
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ tone: 'error', text: 'Organization logo must be 5 MB or smaller.' })
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result)
        setFeedback(null)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleLookup = async () => {
    setLookingUp(true)
    setFeedback(null)
    const found = await lookupOrganization()
    setLookingUp(false)
    if (found) {
      setFeedback({ tone: 'info', text: `Loaded organization record "${found.name}".` })
    } else {
      setFeedback({
        tone: 'info',
        text: 'No existing organization record returned. Complete the form below to create one.',
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    if (!name.trim() || !supportEmail.trim()) {
      setFeedback({ tone: 'error', text: 'Organization name and support email are required.' })
      return
    }
    setSaving(true)
    const res = await saveOrganization({
      name: name.trim(),
      supportEmail: supportEmail.trim(),
      supportPhone: supportPhone.trim() || undefined,
      city: city.trim() || undefined,
      description: description.trim() || undefined,
      logoUrl: logoUrl || undefined,
    })
    setSaving(false)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Failed to save organization details.' })
      return
    }
    setFeedback({
      tone: 'success',
      text: organization
        ? `Organization "${res.organization?.name}" updated.`
        : `Organization "${res.organization?.name}" created and linked to your workspace.`,
    })
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              Organization Setup
            </h1>
            <Badge variant="lime">Organizer Only</Badge>
            {!backendConfigured && <Badge variant="preview">Local Workspace</Badge>}
          </div>
          <p className="mt-1 text-sm text-tw-ink-muted">
            Configure your organization profile, public support contact, and uploaded logo.
          </p>
        </div>

        <Button type="button" variant="secondary" onClick={handleLookup} disabled={lookingUp}>
          <RefreshCw className={`h-4 w-4 ${lookingUp ? 'animate-spin' : ''}`} />
          {lookingUp ? 'Checking...' : 'Sync Organization'}
        </Button>
      </div>

      {feedback && <StateBanner tone={feedback.tone} title={feedback.text} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4.5 w-4.5" />
              Active Identity
            </CardTitle>
            <CardDescription>
              Displayed in workspace breadcrumbs and official event communications.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-tw-border bg-tw-canvas">
                {logoUrl ? (
                  <img src={logoUrl} alt="Organization logo" className="h-full w-full object-cover" />
                ) : (
                  <Building2 className="h-7 w-7 text-tw-ink-muted" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-tw-ink">
                  {organization?.name || 'Not configured'}
                </p>
                <p className="truncate text-xs text-tw-ink-muted">
                  {organization?.supportEmail || supportEmail}
                </p>
                {organization?.city && (
                  <p className="mt-0.5 text-xs text-tw-ink-muted">{organization.city}</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-tw-border bg-tw-canvas px-3.5 py-2.5 text-xs text-tw-ink-muted flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#4D7C0F] shrink-0" />
              <span>
                {organization
                  ? 'Organization profile linked. Updates refresh header context immediately.'
                  : 'Create your organization profile to enable full workspace branding.'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>{organization ? 'Update Organization Details' : 'Create Organization'}</CardTitle>
            <CardDescription>
              Required fields: organization name and support email address.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-tw-border-strong bg-tw-canvas/60 p-4 transition-colors hover:border-tw-charcoal">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-tw-border bg-white">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo preview" className="h-full w-full object-cover" />
                  ) : (
                    <ImagePlus className="h-5 w-5 text-tw-ink-muted" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-tw-ink">Upload organization logo</p>
                  <p className="text-[11px] text-tw-ink-muted">Square PNG or JPG &bull; Max 5 MB</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleLogoPick(e.target.files?.[0])}
                />
              </label>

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
                  <Label htmlFor="org-email">Support email *</Label>
                  <Input
                    id="org-email"
                    type="email"
                    placeholder="support@organization.com"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="org-phone">Support phone</Label>
                  <Input
                    id="org-phone"
                    placeholder="+91 98765 00001"
                    value={supportPhone}
                    onChange={(e) => setSupportPhone(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="org-city">Primary city</Label>
                  <Input
                    id="org-city"
                    placeholder="e.g., Vadodara"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="org-desc">Description</Label>
                <Textarea
                  id="org-desc"
                  placeholder="Describe your organization or venue group..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  <CheckCircle2 className="h-4 w-4" />
                  {saving
                    ? 'Saving...'
                    : organization
                      ? 'Save Organization Changes'
                      : 'Create Organization'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
