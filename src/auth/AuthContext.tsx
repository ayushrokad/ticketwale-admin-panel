import React, { createContext, useCallback, useContext, useState } from 'react';
import type { AdminUser, PermissionAction, PermissionResource, PlatformRole } from '../types/auth';
import { mutateApiResource } from '../services/apiClient';
import { hasPermission, ROLE_PRESETS } from './permissions';

const SESSION_STORAGE_KEY = 'tw_super_admin_session_v1';
const LOGGED_OUT_KEY = 'tw_super_admin_logged_out';

export interface LoginParams {
  email: string;
  password: string;
  rememberMe: boolean;
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}

export interface LoginResult {
  ok: boolean;
  unavailable?: boolean;
  message?: string;
}

interface StoredSession {
  email: string;
  role: PlatformRole;
  rememberMe: boolean;
  signedInAt: string;
}

interface AuthContextValue {
  user: AdminUser;
  isAuthenticated: boolean;
  can: (resource: PermissionResource, action?: PermissionAction) => boolean;
  login: (params: LoginParams) => Promise<LoginResult>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredSession(): StoredSession | null {
  try {
    const raw =
      window.localStorage?.getItem(SESSION_STORAGE_KEY) ??
      window.sessionStorage?.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (parsed.email && parsed.role && parsed.role in ROLE_PRESETS) {
      return {
        email: parsed.email,
        role: parsed.role,
        rememberMe: Boolean(parsed.rememberMe),
        signedInAt: parsed.signedInAt ?? new Date().toISOString(),
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStoredSession(session: StoredSession) {
  try {
    window.sessionStorage?.removeItem(SESSION_STORAGE_KEY);
    window.localStorage?.removeItem(SESSION_STORAGE_KEY);
    window.sessionStorage?.removeItem(LOGGED_OUT_KEY);
    const target = session.rememberMe ? window.localStorage : window.sessionStorage;
    target?.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

function clearStoredSession() {
  try {
    window.localStorage?.removeItem(SESSION_STORAGE_KEY);
    window.sessionStorage?.removeItem(SESSION_STORAGE_KEY);
    window.sessionStorage?.setItem(LOGGED_OUT_KEY, 'true');
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({
  children,
  initialRole = 'super_admin',
  initialAuthenticated,
}: {
  children: React.ReactNode;
  initialRole?: PlatformRole;
  initialAuthenticated?: boolean;
}) {
  const [role, setRole] = useState<PlatformRole>(() => readStoredSession()?.role ?? initialRole);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof initialAuthenticated === 'boolean') return initialAuthenticated;
    try {
      if (window.sessionStorage?.getItem(LOGGED_OUT_KEY) === 'true') {
        return false;
      }
    } catch {
      // ignore
    }
    return true;
  });

  const user = ROLE_PRESETS[role];

  const can = useCallback(
    (resource: PermissionResource, action: PermissionAction = 'view') =>
      isAuthenticated && hasPermission(role, resource, action),
    [isAuthenticated, role]
  );

  const login = useCallback(
    async ({ email, password, rememberMe, baseUrlOverride, fetchImpl }: LoginParams): Promise<LoginResult> => {
      const trimmedEmail = email.trim();
      const configuredBaseUrl = (baseUrlOverride ?? import.meta.env.VITE_API_BASE_URL ?? '').trim();

      if (!configuredBaseUrl && import.meta.env.DEV && !import.meta.env.VITEST) {
        const demoEmail = String(import.meta.env.VITE_DEMO_ADMIN_EMAIL ?? '').trim();
        const demoPassword = String(import.meta.env.VITE_DEMO_ADMIN_PASSWORD ?? '');
        if (demoEmail && demoPassword) {
          if (trimmedEmail.toLowerCase() === demoEmail.toLowerCase() && password === demoPassword) {
            writeStoredSession({
              email: trimmedEmail,
              role: 'super_admin',
              rememberMe,
              signedInAt: new Date().toISOString(),
            });
            setRole('super_admin');
            setIsAuthenticated(true);
            return { ok: true };
          }
          return {
            ok: false,
            unavailable: false,
            message: 'Invalid email or password.',
          };
        }
      }

      const outcome = await mutateApiResource<{ email: string; password: string; rememberMe: boolean }, { role?: PlatformRole }>(
        '/api/super-admin/auth/login',
        'POST',
        { email: trimmedEmail, password, rememberMe },
        'Authentication service is not connected. Configure VITE_API_BASE_URL with POST /api/super-admin/auth/login.',
        { baseUrl: baseUrlOverride, fetchImpl }
      );

      if (outcome.status === 'ready') {
        const nextRole: PlatformRole =
          outcome.data?.role && outcome.data.role in ROLE_PRESETS ? outcome.data.role : initialRole;
        writeStoredSession({
          email: email.trim(),
          role: nextRole,
          rememberMe,
          signedInAt: new Date().toISOString(),
        });
        setRole(nextRole);
        setIsAuthenticated(true);
        return { ok: true };
      }

      if (outcome.status === 'unavailable') {
        return { ok: false, unavailable: true, message: outcome.reason };
      }

      return { ok: false, unavailable: false, message: outcome.message };
    },
    [initialRole]
  );

  const logout = useCallback(() => {
    clearStoredSession();
    setIsAuthenticated(false);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, can, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
