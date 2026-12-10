import React, { createContext, useCallback, useContext, useState } from 'react';
import type {
  OrganizerPermissionResource,
  OrganizerRole,
  OrganizerUser,
} from '../../../types/organizer';
import {
  decryptLoginResponsePayload,
  organizerRequest,
} from '../../../services/organizer/organizerApiClient';
import { hasOrganizerPermission, ORGANIZER_ROLE_LABELS } from './organizerPermissions';

const ORG_SESSION_KEY = 'tw_organizer_session_v1';
const LOCKOUT_KEY = 'tw_organizer_login_lockout_v1';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

interface StoredOrganizerSession {
  user: OrganizerUser;
  token: string;
  rememberMe: boolean;
  signedInAt: string;
}

interface LockoutState {
  attempts: number;
  lockedUntil: number | null;
}

export interface OrganizerLoginParams {
  email: string;
  password: string;
  rememberMe: boolean;
  fcmToken?: string;
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}

export interface OrganizerLoginResult {
  ok: boolean;
  message?: string;
  lockedSecondsRemaining?: number;
}

interface OrganizerAuthContextValue {
  user: OrganizerUser | null;
  token: string | null;
  isAuthenticated: boolean;
  can: (resource: OrganizerPermissionResource) => boolean;
  login: (params: OrganizerLoginParams) => Promise<OrganizerLoginResult>;
  logout: () => void;
}

const OrganizerAuthContext = createContext<OrganizerAuthContextValue | null>(null);

function readStoredSession(): StoredOrganizerSession | null {
  try {
    const raw =
      window.localStorage?.getItem(ORG_SESSION_KEY) ??
      window.sessionStorage?.getItem(ORG_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredOrganizerSession;
    const validRole = parsed?.user?.role ? normalizeRole(parsed.user.role) : null;
    if (parsed?.user?.email && validRole && parsed?.token) {
      return {
        ...parsed,
        user: { ...parsed.user, role: validRole },
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStoredSession(session: StoredOrganizerSession) {
  try {
    const serialized = JSON.stringify(session);
    if (session.rememberMe) {
      window.localStorage?.setItem(ORG_SESSION_KEY, serialized);
      window.sessionStorage?.removeItem(ORG_SESSION_KEY);
    } else {
      window.sessionStorage?.setItem(ORG_SESSION_KEY, serialized);
      window.localStorage?.removeItem(ORG_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function clearStoredSession() {
  try {
    window.localStorage?.removeItem(ORG_SESSION_KEY);
    window.sessionStorage?.removeItem(ORG_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

function readLockout(): LockoutState {
  try {
    const raw = window.sessionStorage?.getItem(LOCKOUT_KEY);
    if (!raw) return { attempts: 0, lockedUntil: null };
    return JSON.parse(raw) as LockoutState;
  } catch {
    return { attempts: 0, lockedUntil: null };
  }
}

function writeLockout(state: LockoutState) {
  try {
    window.sessionStorage?.setItem(LOCKOUT_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function normalizeRole(rawRole: unknown): OrganizerRole | null {
  if (rawRole === undefined || rawRole === null) return null;
  const val = String(rawRole).trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (val === 'organizer') return 'organizer';
  if (val === 'admin') return 'admin';
  if (val === 'sub_admin' || val === 'subadmin') return 'sub_admin';
  if (val === 'gate_staff' || val === 'gatestaff') return 'gate_staff';
  return null;
}

export function OrganizerAuthProvider({
  children,
  initialUser,
  initialToken,
}: {
  children: React.ReactNode;
  initialUser?: OrganizerUser | null;
  initialToken?: string | null;
}) {
  const stored = initialUser === undefined ? readStoredSession() : null;
  const [user, setUser] = useState<OrganizerUser | null>(
    initialUser !== undefined ? initialUser : stored?.user ?? null
  );
  const [token, setToken] = useState<string | null>(
    initialToken !== undefined ? initialToken : stored?.token ?? null
  );

  const isAuthenticated = Boolean(user && token);

  const can = useCallback(
    (resource: OrganizerPermissionResource) => {
      if (!user) return false;
      return hasOrganizerPermission(user.role, resource);
    },
    [user]
  );

  const login = useCallback(async (params: OrganizerLoginParams): Promise<OrganizerLoginResult> => {
    const lock = readLockout();
    if (lock.lockedUntil && Date.now() < lock.lockedUntil) {
      const remaining = Math.ceil((lock.lockedUntil - Date.now()) / 1000);
      return {
        ok: false,
        lockedSecondsRemaining: remaining,
        message: `Too many failed attempts. Try again in ${remaining}s.`,
      };
    }

    const res = await organizerRequest<unknown>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({
          email: params.email.trim(),
          password: params.password,
          ...(params.fcmToken ? { fcmToken: params.fcmToken } : {}),
        }),
      },
      {
        baseUrlOverride: params.baseUrlOverride,
        fetchImpl: params.fetchImpl,
      }
    );

    if (!res.ok) {
      if (res.status === 401 || res.status === 400) {
        const nextAttempts = lock.attempts + 1;
        if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
          const lockedUntil = Date.now() + LOCKOUT_MS;
          writeLockout({ attempts: nextAttempts, lockedUntil });
          return {
            ok: false,
            lockedSecondsRemaining: 60,
            message: 'Too many failed attempts. Account temporarily locked for 60 seconds.',
          };
        }
        writeLockout({ attempts: nextAttempts, lockedUntil: null });
      }
      return { ok: false, message: res.message };
    }

    const payload = await decryptLoginResponsePayload(res.data);
    const dataObj =
      payload.data && typeof payload.data === 'object'
        ? (payload.data as Record<string, unknown>)
        : payload;

    const extractedToken = String(
      dataObj.token ?? dataObj.jwt ?? payload.token ?? payload.jwt ?? ''
    );

    if (!extractedToken) {
      return { ok: false, message: 'Authentication token missing from server response.' };
    }

    const role = normalizeRole(dataObj.role ?? payload.role);
    if (!role) {
      return { ok: false, message: 'Access denied: unrecognized or missing account role.' };
    }
    const nextUser: OrganizerUser = {
      name: String(dataObj.name ?? dataObj.fullName ?? ORGANIZER_ROLE_LABELS[role]),
      email: String(dataObj.email ?? params.email.trim()),
      role,
      organizationId: dataObj.organizationId ? String(dataObj.organizationId) : undefined,
      organizationName: dataObj.organizationName ? String(dataObj.organizationName) : undefined,
    };

    writeLockout({ attempts: 0, lockedUntil: null });
    writeStoredSession({
      user: nextUser,
      token: extractedToken,
      rememberMe: params.rememberMe,
      signedInAt: new Date().toISOString(),
    });
    setUser(nextUser);
    setToken(extractedToken);
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setUser(null);
    setToken(null);
  }, []);

  return (
    <OrganizerAuthContext.Provider value={{ user, token, isAuthenticated, can, login, logout }}>
      {children}
    </OrganizerAuthContext.Provider>
  );
}

export function useOrganizerAuth(): OrganizerAuthContextValue {
  const ctx = useContext(OrganizerAuthContext);
  if (!ctx) {
    throw new Error('useOrganizerAuth must be used inside OrganizerAuthProvider.');
  }
  return ctx;
}
