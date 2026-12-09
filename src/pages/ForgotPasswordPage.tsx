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
    <div className="auth-minimal-shell">
      <main className="auth-minimal-main">
        <div className="auth-minimal-column">
          <header className="auth-minimal-header">
            <img
              src="/assets/brand/ticketwale-logo-dark.png"
              alt="Ticketwale"
              className="auth-minimal-logo"
            />
            <div className="auth-minimal-heading-group">
              <h1 className="auth-minimal-title">Reset password</h1>
              <p className="auth-minimal-subtitle">
                Enter your administrator email address to request a password reset link.
              </p>
            </div>
          </header>

          <div className="auth-minimal-card">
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
              <FormField id="fp-email" label="Email address" required error={emailError || undefined}>
                <TextField
                  id="fp-email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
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

              <Link to="/login" className="tw-link type-callout" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, alignSelf: 'center' }}>
                <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Back to sign in</span>
              </Link>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
