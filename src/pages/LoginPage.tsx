import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { MotionPage } from '@/components/motion';
import { type AuthFeedbackState } from '@/features/auth/components/AuthenticationFeedback';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { RequestAccessDialog } from '@/features/auth/components/RequestAccessDialog';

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

  const locationState = location.state as { from?: string; reason?: string } | null;
  const fromPath =
    locationState?.from && locationState.from !== '/login'
      ? locationState.from
      : '/dashboard';

  const hasExpiredParam =
    locationState?.reason === 'expired' ||
    new URLSearchParams(location.search).get('session') === 'expired';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [requestAccessOpen, setRequestAccessOpen] = useState(false);
  const [feedback, setFeedback] = useState<AuthFeedbackState | null>(() =>
    hasExpiredParam
      ? {
          kind: 'expired',
          message: 'Your previous session expired. Sign in again to continue.',
        }
      : null
  );

  useEffect(() => {
    if (hasExpiredParam) {
      setFeedback({
        kind: 'expired',
        message: 'Your previous session expired. Sign in again to continue.',
      });
    }
  }, [hasExpiredParam]);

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
      setEmailError('Email address is required.');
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

    setFeedback(null);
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
        setFeedback({
          kind: result.unavailable ? 'unavailable' : 'error',
          message: result.message ?? 'Invalid email or password.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <MotionPage routeKey="/login" className="auth-minimal-shell">
      <main className="auth-minimal-main">
        <LoginForm
          email={email}
          password={password}
          rememberMe={rememberMe}
          emailError={emailError}
          passwordError={passwordError}
          feedback={feedback}
          submitting={submitting}
          onEmailChange={(next) => {
            setEmail(next);
            if (emailError) setEmailError('');
          }}
          onPasswordChange={(next) => {
            setPassword(next);
            if (passwordError) setPasswordError('');
          }}
          onRememberMeChange={setRememberMe}
          onSubmit={handleSubmit}
          onRequestAccess={() => setRequestAccessOpen(true)}
        />
      </main>

      <RequestAccessDialog
        open={requestAccessOpen}
        onClose={() => setRequestAccessOpen(false)}
      />
    </MotionPage>
  );
}
