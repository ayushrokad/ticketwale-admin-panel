import React, { useState } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { FormField } from '../components/ui/FormField';
import { UnavailableState } from '../components/ui/StateViews';
import { TextField } from '../components/ui/controls';
import { mutateApiResource } from '../services/apiClient';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'ready' | 'unavailable' | 'error';
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Enter a valid administrator email address.');
      return;
    }
    setEmailError('');
    setSubmitting(true);
    try {
      const outcome = await mutateApiResource(
        '/api/super-admin/auth/forgot-password',
        'POST',
        { email: trimmed },
        'Password recovery requires a connected authentication service (POST /api/super-admin/auth/forgot-password).'
      );
      if (outcome.status === 'ready') {
        setStatusMessage({
          kind: 'ready',
          text: 'If an administrator account matches that email, recovery instructions have been dispatched.',
        });
      } else if (outcome.status === 'unavailable') {
        setStatusMessage({ kind: 'unavailable', text: outcome.reason });
      } else {
        setStatusMessage({ kind: 'error', text: outcome.message });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-split-shell">
      <main className="auth-form-pane">
        <div className="auth-form-card">
          <div className="auth-brand-header">
            <img
              src="/assets/brand/ticketwale-icon.png"
              alt="Ticketwale"
              className="auth-brand-mark"
            />
            <h1 className="type-large-title">Reset password</h1>
            <p className="type-body" style={{ color: 'var(--text-secondary)' }}>
              Enter your administrator email to request a password reset link.
            </p>
          </div>

          {statusMessage?.kind === 'unavailable' ? (
            <UnavailableState
              title="Password recovery unavailable"
              reason={statusMessage.text}
            />
          ) : statusMessage ? (
            <div
              role="status"
              className={`auth-alert ${statusMessage.kind === 'error' ? 'is-error' : 'is-ready'}`}
            >
              <div className="type-footnote">{statusMessage.text}</div>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="auth-form-fields">
            <FormField id="fp-email" label="Work email" required error={emailError || undefined}>
              <TextField
                id="fp-email"
                type="email"
                autoComplete="email"
                placeholder="admin@ticketwale.in"
                value={email}
                error={Boolean(emailError)}
                onChange={(next) => {
                  setEmail(next);
                  if (emailError) setEmailError('');
                }}
              />
            </FormField>

            <Button type="submit" variant="primary" disabled={submitting} className="auth-submit-btn">
              <Mail size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>{submitting ? 'Submitting…' : 'Request reset link'}</span>
            </Button>

            <Link to="/login" className="tw-link type-callout" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Back to sign in</span>
            </Link>
          </form>
        </div>
      </main>

      <aside className="auth-brand-pane" aria-label="Ticketwale platform visual">
        <div className="auth-ticket-pattern" aria-hidden="true" />
        <div className="auth-brand-pane-inner">
          <img
            src="/assets/brand/ticketwale-logo-light.png"
            alt="Ticketwale"
            className="auth-pane-logo"
          />
          <p className="auth-pane-tagline">
            Super Admin accounts are centrally governed and audited.
          </p>
        </div>
      </aside>
    </div>
  );
}
