import { API_CONFIG } from '../data/apiConfig';
import { resolveBackendRole, type ResolvedRole } from './RoleResolver';

export interface LoginRequestParams {
  email: string;
  password: string;
  rememberMe: boolean;
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}

export interface AuthAttemptOutcome {
  ok: boolean;
  unavailable?: boolean;
  message?: string;
  resolved?: ResolvedRole;
  token?: string;
  name?: string;
}

interface RawAuthPayload {
  role?: string;
  token?: string;
  jwt?: string;
  name?: string;
  message?: string;
  status?: string;
  accountStatus?: string;
  code?: string;
}

function isAccountDisabledSignal(payload: RawAuthPayload): boolean {
  const signalText = `${payload.accountStatus ?? ''} ${payload.status ?? ''} ${payload.code ?? ''} ${payload.message ?? ''}`.toLowerCase();
  return /suspend|disable|deactivat|inactive|locked|blocked/.test(signalText);
}

function mapHttpAuthFailure(status: number, payload: RawAuthPayload, isLocalDev: boolean): AuthAttemptOutcome {
  if (status === 404 || status === 501) {
    return {
      ok: false,
      unavailable: true,
      message: isLocalDev
        ? 'Authentication service is not configured. Configure VITE_API_BASE_URL or local .env dev credentials.'
        : 'Authentication service is unavailable or not configured on the API server.',
    };
  }

  if (status === 401) {
    // Keep 401 generic so attackers cannot enumerate existing email addresses.
    return {
      ok: false,
      unavailable: false,
      message: 'Invalid email or password.',
    };
  }

  if (status === 403 || status === 423) {
    if (isAccountDisabledSignal(payload)) {
      return {
        ok: false,
        unavailable: false,
        message: 'This account is suspended or disabled. Contact your Ticketwale administrator.',
      };
    }
    return {
      ok: false,
      unavailable: false,
      message: 'Your account does not have permission to sign in to the management portal.',
    };
  }

  if (status === 429) {
    return {
      ok: false,
      unavailable: false,
      message: 'Too many sign-in attempts. Please wait a moment before trying again.',
    };
  }

  if (status >= 500) {
    return {
      ok: false,
      unavailable: false,
      message: 'Authentication service encountered an unexpected error. Please try again shortly.',
    };
  }

  return {
    ok: false,
    unavailable: false,
    message: isAccountDisabledSignal(payload)
      ? 'This account is suspended or disabled. Contact your Ticketwale administrator.'
      : 'Unable to sign in. Please verify your email and password.',
  };
}

/**
 * Executes an email + password login against the local dev middleware (in DEV)
 * or configured VITE_API_BASE_URL authentication endpoint, validating response
 * integrity and resolving roles strictly from the trusted server response.
 */
export async function performLoginRequest(params: LoginRequestParams): Promise<AuthAttemptOutcome> {
  const trimmedEmail = params.email.trim();
  const configuredBaseUrl = (
    params.baseUrlOverride ??
    import.meta.env.VITE_API_BASE_URL ??
    API_CONFIG.baseUrl ??
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const fetcher = params.fetchImpl ?? fetch;

  const isLocalDevMiddleware = !configuredBaseUrl && import.meta.env.DEV && !import.meta.env.VITEST;
  if (!configuredBaseUrl && !isLocalDevMiddleware) {
    return {
      ok: false,
      unavailable: true,
      message: 'Authentication service is not connected. Configure VITE_API_BASE_URL with POST /api/super-admin/auth/login.',
    };
  }

  const targetUrl = isLocalDevMiddleware
    ? '/api/super-admin/auth/login'
    : `${configuredBaseUrl}/api/super-admin/auth/login`;

  let res: Response;
  try {
    res = await fetcher(targetUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: trimmedEmail,
        password: params.password,
        rememberMe: params.rememberMe,
      }),
    });
  } catch {
    return {
      ok: false,
      unavailable: true,
      message: isLocalDevMiddleware
        ? 'Unable to reach local development authentication endpoint.'
        : 'Unable to reach the authentication service. Check your network connection and try again.',
    };
  }

  const rawBody = (await res.json().catch(() => null)) as unknown;
  const payload: RawAuthPayload =
    rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
      ? (rawBody as RawAuthPayload)
      : {};

  if (!res.ok) {
    return mapHttpAuthFailure(res.status, payload, isLocalDevMiddleware);
  }

  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return {
      ok: false,
      unavailable: false,
      message: 'Access denied: unexpected response format from authentication service.',
    };
  }

  if (isAccountDisabledSignal(payload)) {
    return {
      ok: false,
      unavailable: false,
      message: 'This account is suspended or disabled. Contact your Ticketwale administrator.',
    };
  }

  const resolved = resolveBackendRole(payload.role);
  if (resolved.ecosystem === 'unsupported') {
    return {
      ok: false,
      unavailable: false,
      message: `Access denied: unrecognized account role (${resolved.rawRole}).`,
    };
  }

  const authToken = String(payload.token ?? payload.jwt ?? '').trim();
  if (resolved.ecosystem === 'organizer' && !authToken) {
    return {
      ok: false,
      unavailable: false,
      message: 'Authentication token missing from server response.',
    };
  }

  return {
    ok: true,
    resolved,
    token: authToken || undefined,
    name: payload.name ? String(payload.name) : undefined,
  };
}
