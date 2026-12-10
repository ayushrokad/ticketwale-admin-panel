import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, type LocalPreviewPanelKey } from '@/auth/AuthContext';
import { fetchDevAuthConfigStatus } from '@/auth/authHelpers';
import { MotionPage } from '@/components/motion';
import { canUseLocalPanelShortcuts, getAuthServiceDescriptor } from '@/config/envConfig';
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
  const { isAuthenticated, login, enterLocalPreviewPanel } = useAuth();
  const showLocalPanelShortcuts = canUseLocalPanelShortcuts(apiBaseUrlOverride);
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
  const authDescriptor = getAuthServiceDescriptor(apiBaseUrlOverride);
  const [requestAccessOpen, setRequestAccessOpen] = useState(false);
  const [feedback, setFeedback] = useState<AuthFeedbackState | null>(() => {
    if (hasExpiredParam) {
      return {
        kind: 'expired',
        message: 'Your previous session expired. Sign in again to continue.',
      };
    }
    if (!authDescriptor.isTestRuntime) {
      if (authDescriptor.mode === 'misconfigured') {
        return {
          kind: 'unavailable',
          title: 'Authentication configuration error',
          message: authDescriptor.setupSummary,
        };
      }
      if (authDescriptor.mode === 'not_configured') {
        return {
          kind: 'unavailable',
          title: 'Authentication service unavailable',
          message: authDescriptor.setupSummary,
        };
      }
      if (authDescriptor.mode === 'dev_auth_enabled') {
        return {
          kind: 'info',
          title: 'Development authentication mode',
          message: 'Local development sign-in is enabled via .env.local.',
        };
      }
      if (authDescriptor.mode === 'organizer_backend_configured') {
        return {
          kind: 'info',
          title: 'Live Organizer API mode',
          message: `Signing in authenticates against ${authDescriptor.organizerApiBaseUrl}.`,
        };
      }
    }
    return null;
  });

  useEffect(() => {
    if (hasExpiredParam) {
      setFeedback({
        kind: 'expired',
        message: 'Your previous session expired. Sign in again to continue.',
      });
      return;
    }

    if (authDescriptor.isTestRuntime || authDescriptor.mode !== 'dev_auth_enabled') {
      return;
    }

    let cancelled = false;
    fetchDevAuthConfigStatus(fetchImpl).then((status) => {
      if (cancelled || !status) return;
      if (status.configuredAccountCount === 0) {
        setFeedback({
          kind: 'unavailable',
          title: 'Development credentials not set',
          message:
            'VITE_ENABLE_DEV_AUTH=true is enabled, but no DEV_AUTH_* accounts are configured in .env.local.',
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hasExpiredParam, authDescriptor.isTestRuntime, authDescriptor.mode, fetchImpl]);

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
          title: result.title,
          message: result.message ?? 'Invalid email or password.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleLocalPanelEntry(panel: LocalPreviewPanelKey) {
    const destination = enterLocalPreviewPanel(panel, apiBaseUrlOverride);
    if (destination) {
      navigate(destination, { replace: true });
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
          showLocalPanelShortcuts={showLocalPanelShortcuts}
          onEnterLocalPanel={handleLocalPanelEntry}
        />
      </main>

      <RequestAccessDialog
        open={requestAccessOpen}
        onClose={() => setRequestAccessOpen(false)}
      />
    </MotionPage>
  );
}
