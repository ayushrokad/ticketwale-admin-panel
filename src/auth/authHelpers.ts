import {
  getAuthServiceDescriptor,
  type AuthServiceDescriptor,
  type EnvironmentConfig,
  ENV_CONFIG,
} from '../config/envConfig';
import { decryptLoginResponsePayload } from '../services/organizer/organizerApiClient';
import { resolveBackendRole, type ResolvedRole } from './RoleResolver';

export interface LoginRequestParams {
  email: string;
  password: string;
  rememberMe: boolean;
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
  envConfigOverride?: EnvironmentConfig;
}

export interface AuthAttemptOutcome {
  ok: boolean;
  unavailable?: boolean;
  title?: string;
  message?: string;
  resolved?: ResolvedRole;
  token?: string;
  name?: string;
}

export interface DevAuthConfigProbe {
  devAuthEnabled: boolean;
  configuredAccountCount: number;
}

interface RawAuthPayload {
  role?: string;
  token?: string;
  jwt?: string;
  name?: string;
  fullName?: string;
  message?: string;
  status?: string;
  accountStatus?: string;
  code?: string;
  data?: Record<string, unknown>;
}

function isAccountDisabledSignal(payload: RawAuthPayload): boolean {
  const signalText = `${payload.accountStatus ?? ''} ${payload.status ?? ''} ${payload.code ?? ''} ${payload.message ?? ''}`.toLowerCase();
  return /suspend|disable|deactivat|inactive|locked|blocked/.test(signalText);
}

function mapHttpAuthFailure(
  status: number,
  payload: RawAuthPayload,
  descriptor: AuthServiceDescriptor
): AuthAttemptOutcome {
  if (status === 404 || status === 501) {
    if (descriptor.mode === 'dev_auth_enabled') {
      if (payload.code === 'DEV_AUTH_NO_ACCOUNTS') {
        return {
          ok: false,
          unavailable: true,
          title: 'Development credentials not set',
          message:
            payload.message ??
            'VITE_ENABLE_DEV_AUTH=true is enabled, but no DEV_AUTH_* accounts are configured in .env.local.',
        };
      }
      return {
        ok: false,
        unavailable: true,
        title: 'Authentication service unavailable',
        message:
          payload.message ??
          'Authentication service is not configured. Set VITE_API_BASE_URL or configure DEV_AUTH_* accounts in .env.local.',
      };
    }

    if (descriptor.mode === 'organizer_backend_configured') {
      return {
        ok: false,
        unavailable: true,
        title: 'Authentication endpoint unavailable',
        message: `Configured Organizer API server returned HTTP ${status} on /auth/login. Verify VITE_ORGANIZER_API_BASE_URL (${descriptor.organizerApiBaseUrl}).`,
      };
    }

    return {
      ok: false,
      unavailable: true,
      title: 'Authentication endpoint unavailable',
      message: `Configured API server returned HTTP ${status} on /api/super-admin/auth/login. Verify VITE_API_BASE_URL (${descriptor.apiBaseUrl}) points to a Super Admin authentication backend.`,
    };
  }

  if (status === 401) {
    // Keep 401 generic so callers cannot enumerate whether an email address exists.
    return {
      ok: false,
      unavailable: false,
      title: 'Sign-in failed',
      message: 'Invalid email or password.',
    };
  }

  if (status === 403 || status === 423) {
    if (isAccountDisabledSignal(payload)) {
      return {
        ok: false,
        unavailable: false,
        title: 'Account unavailable',
        message: 'This account is suspended or disabled. Contact your Ticketwale administrator.',
      };
    }
    return {
      ok: false,
      unavailable: false,
      title: 'Sign-in failed',
      message: 'Your account does not have permission to sign in to the management portal.',
    };
  }

  if (status === 429) {
    return {
      ok: false,
      unavailable: false,
      title: 'Too many attempts',
      message: 'Too many sign-in attempts. Please wait a moment before trying again.',
    };
  }

  if (status === 502 || status === 503 || status === 504) {
    return {
      ok: false,
      unavailable: true,
      title: 'Authentication service temporarily unavailable',
      message: `Unable to complete sign-in because the configured backend returned HTTP ${status}. Verify backend availability and try again shortly.`,
    };
  }

  if (status >= 500) {
    return {
      ok: false,
      unavailable: false,
      title: 'Authentication error',
      message: 'Authentication service encountered an unexpected error. Please try again shortly.',
    };
  }

  return {
    ok: false,
    unavailable: false,
    title: 'Sign-in failed',
    message: isAccountDisabledSignal(payload)
      ? 'This account is suspended or disabled. Contact your Ticketwale administrator.'
      : 'Unable to sign in. Please verify your email and password.',
  };
}

/**
 * Safely checks whether the dev Vite middleware has local DEV_AUTH_* accounts
 * configured without ever transmitting credentials to the browser.
 */
export async function fetchDevAuthConfigStatus(
  fetchImpl?: typeof fetch
): Promise<DevAuthConfigProbe | null> {
  if (!ENV_CONFIG.devAuthEnabled) {
    return null;
  }
  const fetcher = fetchImpl ?? fetch;
  try {
    const res = await fetcher('/api/super-admin/auth/config-status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const body = (await res.json()) as Partial<DevAuthConfigProbe>;
    return {
      devAuthEnabled: Boolean(body.devAuthEnabled),
      configuredAccountCount: Number(body.configuredAccountCount ?? 0),
    };
  } catch {
    return null;
  }
}

/**
 * Executes an email + password login against:
 * - Super Admin unified backend (`VITE_API_BASE_URL/api/super-admin/auth/login`), or
 * - Live Organizer REST backend (`VITE_ORGANIZER_API_BASE_URL/auth/login`), or
 * - Explicit local DEV-only middleware (`VITE_ENABLE_DEV_AUTH=true`).
 */
export async function performLoginRequest(params: LoginRequestParams): Promise<AuthAttemptOutcome> {
  const trimmedEmail = params.email.trim();
  const descriptor = getAuthServiceDescriptor(
    params.baseUrlOverride,
    params.envConfigOverride ?? ENV_CONFIG
  );

  if (descriptor.mode === 'misconfigured') {
    return {
      ok: false,
      unavailable: true,
      title: 'Authentication configuration error',
      message: descriptor.setupSummary,
    };
  }

  if (descriptor.mode === 'not_configured') {
    return {
      ok: false,
      unavailable: true,
      title: 'Authentication service unavailable',
      message: descriptor.setupSummary,
    };
  }

  const fetcher = params.fetchImpl ?? fetch;
  const isDevAuth = descriptor.mode === 'dev_auth_enabled';
  const isOrganizerLiveAuth = descriptor.mode === 'organizer_backend_configured';
  const targetUrl = isDevAuth
    ? '/api/super-admin/auth/login'
    : isOrganizerLiveAuth
      ? `${descriptor.organizerApiBaseUrl}/auth/login`
      : `${descriptor.apiBaseUrl}/api/super-admin/auth/login`;

  const requestBody = isOrganizerLiveAuth
    ? { email: trimmedEmail, password: params.password }
    : { email: trimmedEmail, password: params.password, rememberMe: params.rememberMe };

  let res: Response;
  try {
    res = await fetcher(targetUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });
  } catch {
    return {
      ok: false,
      unavailable: true,
      title: 'Authentication service unavailable',
      message: isDevAuth
        ? 'Unable to reach the local Vite development authentication endpoint. Ensure npm run dev is running.'
        : 'Unable to reach the authentication service. The configured API server may be offline or experiencing a network issue.',
    };
  }

  const rawBody = (await res.json().catch(() => null)) as unknown;
  const unwrapped = isOrganizerLiveAuth && res.ok
    ? await decryptLoginResponsePayload(rawBody)
    : rawBody;
  const nestedData =
    unwrapped && typeof unwrapped === 'object' && !Array.isArray(unwrapped) && 'data' in unwrapped
      ? ((unwrapped as RawAuthPayload).data ?? unwrapped)
      : unwrapped;
  const payload: RawAuthPayload =
    nestedData && typeof nestedData === 'object' && !Array.isArray(nestedData)
      ? (nestedData as RawAuthPayload)
      : rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
        ? (rawBody as RawAuthPayload)
        : {};

  if (!res.ok) {
    return mapHttpAuthFailure(res.status, payload, descriptor);
  }

  if (!unwrapped || typeof unwrapped !== 'object' || Array.isArray(unwrapped)) {
    return {
      ok: false,
      unavailable: false,
      title: 'Sign-in failed',
      message: 'Access denied: unexpected response format from authentication service.',
    };
  }

  if (isAccountDisabledSignal(payload)) {
    return {
      ok: false,
      unavailable: false,
      title: 'Account unavailable',
      message: 'This account is suspended or disabled. Contact your Ticketwale administrator.',
    };
  }

  const topPayload = unwrapped as RawAuthPayload;
  const resolved = resolveBackendRole(payload.role ?? topPayload.role);
  if (resolved.ecosystem === 'unsupported') {
    return {
      ok: false,
      unavailable: false,
      title: 'Sign-in failed',
      message: `Access denied: unrecognized account role (${resolved.rawRole}).`,
    };
  }

  // Organizer backend endpoints must never escalate into Super Admin privileges.
  if (isOrganizerLiveAuth && resolved.ecosystem !== 'organizer') {
    return {
      ok: false,
      unavailable: false,
      title: 'Sign-in failed',
      message: 'Access denied: Organizer backend account cannot elevate to Super Admin access.',
    };
  }

  const authToken = String(
    payload.token ?? payload.jwt ?? topPayload.token ?? topPayload.jwt ?? ''
  ).trim();
  if (resolved.ecosystem === 'organizer' && !authToken) {
    return {
      ok: false,
      unavailable: false,
      title: 'Sign-in failed',
      message: 'Authentication token missing from server response.',
    };
  }

  const displayName = payload.name ?? payload.fullName ?? topPayload.name ?? topPayload.fullName;

  return {
    ok: true,
    resolved,
    token: authToken || undefined,
    name: displayName ? String(displayName) : undefined,
  };
}
