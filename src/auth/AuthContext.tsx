import React, { createContext, useCallback, useContext, useState } from 'react';
import type { AdminUser, PermissionAction, PermissionResource, PlatformRole } from '../types/auth';
import { mutateApiResource } from '../services/apiClient';
import { hasPermission, ROLE_PRESETS } from './permissions';
import { resolveBackendRole } from './RoleResolver';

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
  redirectTo?: string;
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
    if (import.meta.env.VITEST) {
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
      const trimmedEmail = email.trim();
      const configuredBaseUrl = (baseUrlOverride ?? import.meta.env.VITE_API_BASE_URL ?? '').trim();

      if (!configuredBaseUrl && import.meta.env.DEV && !import.meta.env.VITEST) {
        try {
          const fetcher = fetchImpl ?? fetch;
          const res = await fetcher('/api/super-admin/auth/login', {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email: trimmedEmail, password, rememberMe }),
          });
          if (res.ok) {
            const payload = (await res.json()) as { role?: string; token?: string; jwt?: string; name?: string };
            const resolved = resolveBackendRole(payload?.role);
            if (resolved.ecosystem === 'unsupported') {
              clearStoredSession();
              clearOrganizerSession();
              return {
                ok: false,
                unavailable: false,
                message: `Access denied: unrecognized account role (${resolved.rawRole}).`,
              };
            }
            if (resolved.ecosystem === 'organizer') {
              const orgToken = String(payload.token ?? payload.jwt ?? '').trim();
              if (!orgToken) {
                clearStoredSession();
                clearOrganizerSession();
                return {
                  ok: false,
                  unavailable: false,
                  message: 'Authentication token missing from server response.',
                };
              }
              clearStoredSession();
              writeOrganizerSession(trimmedEmail, resolved.role, rememberMe, orgToken, payload.name);
              setIsAuthenticated(false);
              return { ok: true, redirectTo: resolved.destination };
            }
            clearOrganizerSession();
            writeStoredSession({
              email: trimmedEmail,
              role: resolved.role,
              rememberMe,
              signedInAt: new Date().toISOString(),
            });
            setRole(resolved.role);
            setIsAuthenticated(true);
            return { ok: true, redirectTo: resolved.destination };
          }
          if (res.status === 404 || res.status === 501) {
            return {
              ok: false,
              unavailable: true,
              message:
                'Authentication service is not configured. Configure VITE_API_BASE_URL or local .env dev credentials.',
            };
          }
          const errPayload = (await res.json().catch(() => ({}))) as { message?: string };
          return {
            ok: false,
            unavailable: false,
            message: errPayload.message ?? 'Invalid email or password.',
          };
        } catch {
          return {
            ok: false,
            unavailable: true,
            message: 'Unable to reach local development authentication endpoint.',
          };
        }
      }

      const outcome = await mutateApiResource<
        { email: string; password: string; rememberMe: boolean },
        { role?: string; token?: string; jwt?: string; name?: string }
      >(
        '/api/super-admin/auth/login',
        'POST',
        { email: trimmedEmail, password, rememberMe },
        'Authentication service is not connected. Configure VITE_API_BASE_URL with POST /api/super-admin/auth/login.',
        { baseUrl: baseUrlOverride, fetchImpl }
      );

      if (outcome.status === 'ready') {
        const resolved = resolveBackendRole(outcome.data?.role);
        if (resolved.ecosystem === 'unsupported') {
          clearStoredSession();
          clearOrganizerSession();
          return {
            ok: false,
            unavailable: false,
            message: `Access denied: unrecognized account role (${resolved.rawRole}).`,
          };
        }
        if (resolved.ecosystem === 'organizer') {
          const orgToken = String(outcome.data?.token ?? outcome.data?.jwt ?? '').trim();
          if (!orgToken) {
            clearStoredSession();
            clearOrganizerSession();
            return {
              ok: false,
              unavailable: false,
              message: 'Authentication token missing from server response.',
            };
          }
          clearStoredSession();
          writeOrganizerSession(
            trimmedEmail,
            resolved.role,
            rememberMe,
            orgToken,
            outcome.data?.name
          );
          setIsAuthenticated(false);
          return { ok: true, redirectTo: resolved.destination };
        }
        clearOrganizerSession();
        writeStoredSession({
          email: email.trim(),
          role: resolved.role,
          rememberMe,
          signedInAt: new Date().toISOString(),
        });
        setRole(resolved.role);
        setIsAuthenticated(true);
        return { ok: true, redirectTo: resolved.destination };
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
    try {
      window.localStorage?.removeItem('tw_organizer_session_v1');
      window.sessionStorage?.removeItem('tw_organizer_session_v1');
    } catch {
      // ignore
    }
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
