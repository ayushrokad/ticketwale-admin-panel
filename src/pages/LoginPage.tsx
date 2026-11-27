import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Copy, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react'
import { TicketwaleLogo } from '@/components/TicketwaleBrand'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/controls'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { getRoleHomeRoute } from '@/lib/permissions'

const SUPPORT_EMAIL = 'support@ticketwale.live'

export function LoginPage() {
  const { login, lookupOrganization, backendConfigured, sessionExpiredNotice } = useAppSession()
  const navigate = useNavigate()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [regModalOpen, setRegModalOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setFormError(null)
    const result = await login(identifier, password, rememberMe)
    setSubmitting(false)
    if (!result.ok || !result.user) {
      setFormError(result.error ?? 'Authentication failed.')
      return
    }
    if (result.user.role === 'ORGANIZER') {
      const org = await lookupOrganization()
      if (!org && !result.user.organizationName) {
        navigate('/organizations/create', { replace: true })
        return
      }
    }
    navigate(getRoleHomeRoute(result.user.role), { replace: true })
  }

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="min-h-dvh w-full bg-tw-canvas flex flex-col lg:flex-row">
      {/* Left architectural overview panel */}
      <div className="relative hidden lg:flex lg:w-[46%] flex-col justify-between border-r border-tw-border bg-tw-charcoal p-10 text-white">
        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-tw-lime">
            <ShieldCheck className="h-3.5 w-3.5" />
            Ticketwale Management Platform
          </div>

          <div className="space-y-4">
            <h1 className="font-display text-4xl font-bold tracking-tight leading-[1.12]">
              Role-Based Event &amp; Venue Operations
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-neutral-300">
              Sign in with your assigned Organizer, Admin, Sub Admin, or Gate Staff account.
              Each role opens its own permission-enforced operational workspace.
            </p>
          </div>
        </div>

        <p className="text-xs text-neutral-400">
          Authorized Management Portal &bull; Separate from the customer-facing Ticketwale
          booking application.
        </p>
      </div>

      {/* Right login panel */}
      <div className="flex flex-1 items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-5">
          <div className="flex items-center justify-between">
            <TicketwaleLogo variant="dark" />
            <Badge variant={backendConfigured ? 'published' : 'neutral'}>
              {backendConfigured ? 'API Connected' : 'Dev Auth'}
            </Badge>
          </div>

          <Card className="overflow-hidden">
            <div className="border-b border-tw-border bg-gradient-to-b from-tw-lime-soft/45 to-white px-6 py-5">
              <h2 className="text-2xl font-bold tracking-tight text-tw-ink">Welcome back</h2>
              <p className="mt-1 text-sm text-tw-ink-muted">
                Sign in to manage your events and team.
              </p>
            </div>

            <CardContent className="p-6 space-y-4">
              {sessionExpiredNotice ? (
                <StateBanner tone="warning" title={sessionExpiredNotice} />
              ) : null}

              {formError ? <StateBanner tone="error" title={formError} /> : null}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="login-identifier">Username or email</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
                    <Input
                      id="login-identifier"
                      type="text"
                      autoComplete="username"
                      placeholder="Enter username or email address"
                      className="pl-10"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="pl-10 pr-10"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-2.5 rounded-md p-1 text-tw-ink-muted hover:text-tw-ink"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-tw-ink cursor-pointer">
                    <Checkbox
                      checked={rememberMe}
                      onCheckedChange={(checked) => setRememberMe(checked === true)}
                    />
                    Remember me
                  </label>
                </div>

                <div className="space-y-2.5 pt-1">
                  <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                    {submitting ? 'Signing in...' : 'Login securely'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    className="w-full"
                    onClick={() => setRegModalOpen(true)}
                  >
                    Request registration
                  </Button>
                </div>
              </form>

              <p className="text-center text-[11px] font-medium text-tw-ink-muted">
                Authorized Ticketwale organizers and staff
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Request Registration Modal */}
      <Dialog open={regModalOpen} onOpenChange={setRegModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Registration</DialogTitle>
            <DialogDescription>Get started with Ticketwale</DialogDescription>
          </DialogHeader>

          <div className="mt-3 space-y-4">
            <p className="text-sm leading-relaxed text-tw-ink-muted">
              Want to manage events or join an existing team? Contact our support team to request
              access to the Ticketwale management panel.
            </p>

            <div className="rounded-2xl border border-tw-border bg-white p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-tw-ink-muted">
                    Support email
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-tw-ink">
                    {SUPPORT_EMAIL}
                  </p>
                  <p className="mt-1 text-xs text-tw-ink-muted">
                    Your email app will open with a prepared access request.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  onClick={handleCopyEmail}
                  aria-label="Copy support email"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>

              <Button asChild className="w-full">
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    'Ticketwale Management Panel Access Request'
                  )}`}
                >
                  <Mail className="h-4 w-4" />
                  Compose registration request
                </a>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
