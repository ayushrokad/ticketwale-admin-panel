import React, { createContext, useCallback, useContext, useState } from 'react';
import { canUseLocalPanelShortcuts, ENV_CONFIG } from '../config/envConfig';
import type { AdminUser, PermissionAction, PermissionResource, PlatformRole } from '../types/auth';
import { performLoginRequest } from './authHelpers';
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
  title?: string;
  message?: string;
  redirectTo?: string;
}

interface StoredSession {
  email: string;
  role: PlatformRole;
  rememberMe: boolean;
  signedInAt: string;
  token?: string;
}

export type LocalPreviewPanelKey = 'super_admin' | 'organizer' | 'admin' | 'sub_admin';

interface AuthContextValue {
  user: AdminUser;
  token: string | null;
  isAuthenticated: boolean;
  can: (resource: PermissionResource, action?: PermissionAction) => boolean;
  login: (params: LoginParams) => Promise<LoginResult>;
  enterLocalPreviewPanel: (panel: LocalPreviewPanelKey, baseUrlOverride?: string) => string | null;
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
        token: typeof parsed.token === 'string' && parsed.token.trim() ? parsed.token.trim() : undefined,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function getStoredSuperAdminToken(): string | null {
  try {
    if (window.sessionStorage?.getItem(LOGGED_OUT_KEY) === 'true') {
      return null;
    }
  } catch {
    // ignore
  }
  return readStoredSession()?.token ?? null;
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
  const [token, setToken] = useState<string | null>(() => readStoredSession()?.token ?? null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof initialAuthenticated === 'boolean') return initialAuthenticated;
    try {
      if (window.sessionStorage?.getItem(LOGGED_OUT_KEY) === 'true') {
        return false;
      }
    } catch {
      // ignore
    }
    if (ENV_CONFIG.isTest) {
      return true;
    }
    return Boolean(readStoredSession());
  });

  const user = ROLE_PRESETS[role];

  const can = useCallback(
    (resource: PermissionResource, action: PermissionAction = 'view') =>
      isAuthenticated && hasPermission(role, resource, action),
    [isAuthenticated, role]
  );

function writeOrganizerSession(
  email: string,
  role: 'organizer' | 'admin' | 'sub_admin' | 'gate_staff',
  rememberMe: boolean,
  token: string,
  name?: string
) {
  try {
    const serialized = JSON.stringify({
      user: { name: name ?? role, email, role },
      token,
      rememberMe,
      signedInAt: new Date().toISOString(),
    });
    window.sessionStorage?.removeItem(LOGGED_OUT_KEY);
    if (rememberMe) {
      window.localStorage?.setItem('tw_organizer_session_v1', serialized);
      window.sessionStorage?.removeItem('tw_organizer_session_v1');
    } else {
      window.sessionStorage?.setItem('tw_organizer_session_v1', serialized);
      window.localStorage?.removeItem('tw_organizer_session_v1');
    }
  } catch {
    // ignore storage errors
  }
}

function clearOrganizerSession() {
  try {
    window.localStorage?.removeItem('tw_organizer_session_v1');
    window.sessionStorage?.removeItem('tw_organizer_session_v1');
  } catch {
    // ignore storage errors
  }
}

  const login = useCallback(
    async ({ email, password, rememberMe, baseUrlOverride, fetchImpl }: LoginParams): Promise<LoginResult> => {
      const outcome = await performLoginRequest({
        email,
        password,
        rememberMe,
        baseUrlOverride,
        fetchImpl,
      });

      if (!outcome.ok || !outcome.resolved) {
        if (!outcome.unavailable) {
          clearStoredSession();
          clearOrganizerSession();
        }
        return {
          ok: false,
          unavailable: outcome.unavailable,
          title: outcome.title,
          message: outcome.message ?? 'Unable to sign in. Please verify your email and password.',
        };
      }

      const trimmedEmail = email.trim();
      const { resolved, token, name } = outcome;

      if (resolved.ecosystem === 'organizer' && token) {
        clearStoredSession();
        writeOrganizerSession(trimmedEmail, resolved.role, rememberMe, token, name);
        setToken(null);
        setIsAuthenticated(false);
        return { ok: true, redirectTo: resolved.destination };
      }

      if (resolved.ecosystem === 'super_admin') {
        clearOrganizerSession();
        writeStoredSession({
          email: trimmedEmail,
          role: resolved.role,
          rememberMe,
          signedInAt: new Date().toISOString(),
          token: token || undefined,
        });
        setRole(resolved.role);
        setToken(token || null);
        setIsAuthenticated(true);
        return { ok: true, redirectTo: resolved.destination };
      }

      return {
        ok: false,
        unavailable: false,
        message: 'Access denied: unsupported portal role.',
      };
    },
    []
  );

  const enterLocalPreviewPanel = useCallback(
    (panel: LocalPreviewPanelKey, baseUrlOverride?: string): string | null => {
      if (!import.meta.env.DEV || !canUseLocalPanelShortcuts(baseUrlOverride)) {
        return null;
      }

      if (panel === 'super_admin') {
        clearOrganizerSession();
        const previewToken = 'dev-local-super_admin-token';
        writeStoredSession({
          email: 'super_admin@ticketwale.local',
          role: 'super_admin',
          rememberMe: false,
          signedInAt: new Date().toISOString(),
          token: previewToken,
        });
        setRole('super_admin');
        setToken(previewToken);
        setIsAuthenticated(true);
        return '/dashboard';
      }

      const displayNames: Record<'organizer' | 'admin' | 'sub_admin', string> = {
        organizer: 'Organizer Preview',
        admin: 'Admin Preview',
        sub_admin: 'Sub Admin Preview',
      };
      clearStoredSession();
      writeOrganizerSession(
        `${panel}@ticketwale.local`,
        panel,
        false,
        `dev-local-${panel}-token`,
        displayNames[panel]
      );
      setToken(null);
      setIsAuthenticated(false);
      return '/organizer/dashboard';
    },
    []
  );

  const logout = useCallback(() => {
    clearStoredSession();
    clearOrganizerSession();
    setToken(null);
    setIsAuthenticated(false);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated, can, login, enterLocalPreviewPanel, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
