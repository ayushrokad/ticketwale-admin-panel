export const ORGANIZER_API_BASE_URL = 'https://ticketwale.live/api';

export interface OrganizerApiOptions {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
  token?: string | null;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export type OrganizerApiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      status: number;
      message: string;
      isNetworkError?: boolean;
      isUnauthorized?: boolean;
      isUnavailable?: boolean;
    };

export function resolveOrganizerBaseUrl(override?: string): string {
  const configured = override ?? import.meta.env.VITE_ORGANIZER_API_BASE_URL ?? ORGANIZER_API_BASE_URL;
  return String(configured).trim().replace(/\/+$/, '');
}

/**
 * Only the login response is AES-decrypted when encrypted by the backend;
 * all other endpoints return ordinary JSON.
 */
export async function decryptLoginResponsePayload(
  rawPayload: unknown
): Promise<Record<string, unknown>> {
  if (rawPayload && typeof rawPayload === 'object' && !Array.isArray(rawPayload)) {
    const obj = rawPayload as Record<string, unknown>;
    if (typeof obj.token === 'string' || typeof obj.jwt === 'string' || obj.data) {
      return obj;
    }
  }
  if (typeof rawPayload === 'string') {
    try {
      const parsed = JSON.parse(rawPayload) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // Encrypted string payload requires backend-aligned AES key in VITE_ORGANIZER_AES_KEY
    }
  }
  return {};
}

export async function organizerRequest<T>(
  path: string,
  init: RequestInit = {},
  options: OrganizerApiOptions = {}
): Promise<OrganizerApiResult<T>> {
  if (
    import.meta.env.DEV &&
    !import.meta.env.VITEST &&
    options.token?.startsWith('dev-local-') &&
    !options.baseUrlOverride &&
    !import.meta.env.VITE_ORGANIZER_API_BASE_URL
  ) {
    const { handleDevOrganizerRequest } = await import(
      '../../features/organizer/data/organizerDevFixtures'
    );
    const devRes = handleDevOrganizerRequest(path, init);
    if (devRes.ok) {
      return { ok: true, data: devRes.data as T };
    }
    return {
      ok: false,
      status: devRes.status,
      isUnavailable: devRes.status === 501,
      message: devRes.message,
    };
  }

  const baseUrl = resolveOrganizerBaseUrl(options.baseUrlOverride);
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  const fetcher = options.fetchImpl ?? fetch;

  const headers = new Headers(init.headers);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (options.token) {
    headers.set('jwt', options.token);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), options.timeoutMs ?? 15000);
  if (options.signal) {
    options.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  try {
    const res = await fetcher(url, {
      ...init,
      headers,
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    if (!res.ok) {
      const rawErr =
        parsed && typeof parsed === 'object' && 'message' in parsed
          ? String((parsed as { message: unknown }).message)
          : `Request failed with status ${res.status}.`;
      const isUnauth =
        res.status === 401 || /unauthorized|jwt|token/i.test(rawErr);
      return {
        ok: false,
        status: res.status,
        isUnauthorized: isUnauth,
        isUnavailable: res.status === 501,
        message: isUnauth
          ? 'Your session is not authorized or has expired for this API environment. Please sign in again or verify API configuration.'
          : rawErr,
      };
    }

    return { ok: true, data: parsed as T };
  } catch (err) {
    window.clearTimeout(timeoutId);
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      isNetworkError: true,
      message: isAbort
        ? 'Request timed out. Please try again.'
        : 'Unable to reach Ticketwale servers. Check your connection and retry.',
    };
  }
}
