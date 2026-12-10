import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { MotionCard } from '@/components/motion';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Checkbox, TextField } from '@/components/ui/controls';
import {
  AuthenticationFeedback,
  type AuthFeedbackState,
} from './AuthenticationFeedback';
import type { LocalPreviewPanelKey } from '@/auth/AuthContext';

const LOCAL_PREVIEW_PANEL_OPTIONS: ReadonlyArray<{
  panel: LocalPreviewPanelKey;
  label: string;
}> = [
  { panel: 'super_admin', label: 'Super Admin Panel' },
  { panel: 'organizer', label: 'Organizer Panel' },
  { panel: 'admin', label: 'Admin' },
  { panel: 'sub_admin', label: 'Sub_admin' },
];

export interface LoginFormProps {
  email: string;
  password: string;
  rememberMe: boolean;
  emailError: string;
  passwordError: string;
  feedback: AuthFeedbackState | null;
  submitting: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberMeChange: (checked: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
  onRequestAccess: () => void;
  showLocalPanelShortcuts?: boolean;
  onEnterLocalPanel?: (panel: LocalPreviewPanelKey) => void;
}

export function LoginForm({
  email,
  password,
  rememberMe,
  emailError,
  passwordError,
  feedback,
  submitting,
  onEmailChange,
  onPasswordChange,
  onRememberMeChange,
  onSubmit,
  onRequestAccess,
  showLocalPanelShortcuts = false,
  onEnterLocalPanel,
}: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="auth-minimal-column">
      <header className="auth-minimal-header">
        <img
          src="/assets/brand/ticketwale-logo-dark.png"
          alt="Ticketwale"
          className="auth-minimal-logo"
        />
        <div className="auth-minimal-heading-group">
          <h1 className="auth-minimal-title">Welcome back</h1>
          <p className="auth-minimal-subtitle">
            Sign in to continue to your Ticketwale workspace.
          </p>
        </div>
      </header>

      <MotionCard className="auth-minimal-card">
        <AuthenticationFeedback feedback={feedback} />

        <form onSubmit={onSubmit} noValidate className="auth-form-fields">
          <FormField id="login-email" label="Email address" required error={emailError || undefined}>
            <TextField
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="Enter your email address"
              disabled={submitting}
              prefix={<Mail size={16} strokeWidth={1.6} aria-hidden="true" />}
              value={email}
              error={Boolean(emailError)}
              onChange={onEmailChange}
            />
          </FormField>

          <FormField id="login-password" label="Password" required error={passwordError || undefined}>
            <TextField
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              disabled={submitting}
              prefix={<Lock size={16} strokeWidth={1.6} aria-hidden="true" />}
              value={password}
              error={Boolean(passwordError)}
              onChange={onPasswordChange}
              suffix={
                <button
                  type="button"
                  className="auth-password-toggle"
                  disabled={submitting}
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
              }
            />
          </FormField>

          <div className="auth-form-row">
            <Checkbox
              id="login-remember"
              checked={rememberMe}
              disabled={submitting}
              onChange={onRememberMeChange}
              label="Remember me"
            />
          </div>

          <div className="auth-actions-stack">
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              disabled={submitting}
              className="auth-submit-btn"
            >
              <span>{submitting ? 'Signing in…' : 'Sign in'}</span>
            </Button>

            <Button
              type="button"
              variant="tertiary"
              disabled={submitting}
              className="auth-secondary-btn"
              onClick={onRequestAccess}
            >
              <span>Request access</span>
            </Button>
          </div>
        </form>

        {import.meta.env.DEV && showLocalPanelShortcuts && onEnterLocalPanel && (
          <section className="auth-quick-panels" aria-label="Local preview panel shortcuts">
            <div className="auth-quick-panels-label type-caption">
              Local preview shortcuts (no credentials required)
            </div>
            <div className="auth-quick-panels-grid">
              {LOCAL_PREVIEW_PANEL_OPTIONS.map((item) => (
                <Button
                  key={item.panel}
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={submitting}
                  className="auth-quick-panel-btn"
                  onClick={() => onEnterLocalPanel(item.panel)}
                >
                  <span>{item.label}</span>
                </Button>
              ))}
            </div>
          </section>
        )}
      </MotionCard>

      <p className="auth-minimal-footer type-caption">
        Authorized Ticketwale organizers and staff
      </p>
    </div>
  );
}
