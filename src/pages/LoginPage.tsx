import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { FormField } from '../components/ui/FormField';
import { Checkbox, TextField } from '../components/ui/controls';

export function LoginPage({
  apiBaseUrlOverride,
  fetchImpl,
}: {
  apiBaseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from?: string }).from !== '/login'
      ? (location.state as { from: string }).from
      : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [authError, setAuthError] = useState<{ unavailable?: boolean; message: string } | null>(null);

  const storedOrganizerRole = (() => {
    try {
      const raw =
        window.localStorage?.getItem('tw_organizer_session_v1') ??
        window.sessionStorage?.getItem('tw_organizer_session_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { user?: { role?: string } };
      return parsed?.user?.role ?? null;
    } catch {
      return null;
    }
  })();

  if (isAuthenticated) {
    return <Navigate to={fromPath.startsWith('/organizer') ? '/dashboard' : fromPath} replace />;
  }

  if (storedOrganizerRole) {
    const defaultOrgHome =
      storedOrganizerRole === 'gate_staff' ? '/organizer/scanner' : '/organizer/dashboard';
    return <Navigate to={fromPath.startsWith('/organizer') ? fromPath : defaultOrgHome} replace />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    let hasError = false;

    if (!trimmedEmail) {
      setEmailError('Work email is required.');
      hasError = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      hasError = true;
    } else {
      setEmailError('');
    }

    if (!password) {
      setPasswordError('Password is required.');
      hasError = true;
    } else {
      setPasswordError('');
    }

    if (hasError) return;

    setAuthError(null);
    setSubmitting(true);
    try {
      const result = await login({
        email: trimmedEmail,
        password,
        rememberMe,
        baseUrlOverride: apiBaseUrlOverride,
        fetchImpl,
      });
      if (result.ok) {
        navigate(result.redirectTo ?? fromPath, { replace: true });
      } else {
        setAuthError({
          unavailable: result.unavailable,
          message: result.message ?? 'Unable to sign in. Please verify your credentials.',
        });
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
            <h1 className="type-large-title">Welcome back</h1>
            <p className="type-body" style={{ color: 'var(--text-secondary)' }}>
              Sign in to your Ticketwale workspace.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className={`auth-alert ${authError.unavailable ? 'is-unavailable' : 'is-error'}`}
            >
              <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div className="type-callout" style={{ fontWeight: 600 }}>
                  {authError.unavailable ? 'Authentication service unavailable' : 'Sign-in failed'}
                </div>
                <div className="type-footnote" style={{ marginTop: 2 }}>
                  {authError.message}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="auth-form-fields">
            <FormField id="login-email" label="Work email" required error={emailError || undefined}>
              <TextField
                id="login-email"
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

            <FormField id="login-password" label="Password" required error={passwordError || undefined}>
              <div className="auth-password-wrap">
                <TextField
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  error={Boolean(passwordError)}
                  onChange={(next) => {
                    setPassword(next);
                    if (passwordError) setPasswordError('');
                  }}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff size={16} strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <Eye size={16} strokeWidth={1.5} aria-hidden="true" />
                  )}
                </button>
              </div>
            </FormField>

            <div className="auth-form-row">
              <Checkbox
                id="login-remember"
                checked={rememberMe}
                onChange={setRememberMe}
                label="Remember me"
              />
              <Link to="/forgot-password" className="tw-link type-callout">
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              className="auth-submit-btn"
            >
              <Lock size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>{submitting ? 'Signing in…' : 'Log in'}</span>
            </Button>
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
          <div className="auth-ticket-illustration" aria-hidden="true">
            <div className="auth-abstract-ticket">
              <div className="auth-abstract-ticket-stub" />
              <div className="auth-abstract-ticket-perf" />
              <div className="auth-abstract-ticket-body">
                <span className="auth-abstract-pill" />
                <span className="auth-abstract-line is-wide" />
                <span className="auth-abstract-line is-short" />
              </div>
            </div>
          </div>
          <p className="auth-pane-tagline">
            Executive operations, hybrid settlement governance, and real-time gate control across Ticketwale.
          </p>
        </div>
      </aside>
    </div>
  );
}
