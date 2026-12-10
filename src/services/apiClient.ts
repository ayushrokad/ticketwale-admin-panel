import { getStoredSuperAdminToken } from '../auth/AuthContext';
import { ENV_CONFIG } from '../config/envConfig';
import { API_CONFIG } from '../data/apiConfig';

export type ResourceOutcome<T> =
  | { status: 'ready'; data: T; lastUpdated: string }
  | { status: 'unavailable'; reason: string; lastUpdated: string }
  | { status: 'error'; message: string; isUnauthorized?: boolean; lastUpdated: string };

export interface RequestOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  token?: string | null;
}

export function stampNow(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function resolveBaseUrl(override?: string): string {
  return (override ?? API_CONFIG.baseUrl).trim().replace(/\/+$/, '');
}

export function buildAuthHeaders(
  tokenOverride: string | null | undefined,
  baseHeaders: Record<string, string>
): { headers: Record<string, string>; blockedDevToken: boolean } {
  const rawToken = (tokenOverride !== undefined ? tokenOverride : getStoredSuperAdminToken()) ?? '';
  const cleanToken = rawToken.trim();
  if (cleanToken.startsWith('dev-local-')) {
    return { headers: baseHeaders, blockedDevToken: true };
  }
  if (!cleanToken) {
    return { headers: baseHeaders, blockedDevToken: false };
  }
  return {
    headers: {
      ...baseHeaders,
      Authorization: `Bearer ${cleanToken}`,
    },
    blockedDevToken: false,
  };
}

export async function fetchApiResource<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined | null> = {},
  unavailableMessage = 'No live source is currently connected for this module.',
  options?: RequestOptions
): Promise<ResourceOutcome<T>> {
  const baseUrl = resolveBaseUrl(options?.baseUrl);
  const ts = stampNow();

  if (!baseUrl) {
    if (import.meta.env.DEV && ENV_CONFIG.devPreviewDataEnabled) {
      const { getLocalPreviewResource } = await import('../data/localPreviewDataset');
      const previewData = getLocalPreviewResource<T>(path, params);
      if (previewData !== null) {
        return { status: 'ready', data: previewData, lastUpdated: ts };
      }
    }
    return { status: 'unavailable', reason: unavailableMessage, lastUpdated: ts };
  }

  const { headers, blockedDevToken } = buildAuthHeaders(options?.token, {
    Accept: 'application/json',
  });
  if (blockedDevToken) {
    return {
      status: 'error',
      isUnauthorized: true,
      message:
        'Development session token cannot authorize against a live API backend. Sign in with a live account.',
      lastUpdated: ts,
    };
  }

  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      search.set(k, String(v));
    }
  }
  const qs = search.toString();
  const targetUrl = qs ? `${baseUrl}${path}?${qs}` : `${baseUrl}${path}`;
  const fetcher = options?.fetchImpl ?? fetch;

  try {
    const res = await fetcher(targetUrl, {
      method: 'GET',
      headers,
      signal: options?.signal,
    });
    if (res.status === 404 || res.status === 501) {
      return { status: 'unavailable', reason: unavailableMessage, lastUpdated: ts };
    }
    if (res.status === 401 || res.status === 403) {
      return {
        status: 'error',
        isUnauthorized: res.status === 401,
        message:
          res.status === 401
            ? 'Session authorization required or expired (HTTP 401). Please sign in again.'
            : 'Access denied by the backend API (HTTP 403).',
        lastUpdated: ts,
      };
    }
    if (!res.ok) {
      return {
        status: 'error',
        message: `Service responded with status ${res.status}.`,
        lastUpdated: ts,
      };
    }
    const data = (await res.json()) as T;
    return { status: 'ready', data, lastUpdated: ts };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Unable to reach service.',
      lastUpdated: ts,
    };
  }
}

export async function mutateApiResource<TReq, TRes>(
  path: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body: TReq,
  unavailableMessage = 'Action requires an active connected backend service.',
  options?: RequestOptions
): Promise<ResourceOutcome<TRes>> {
  const baseUrl = resolveBaseUrl(options?.baseUrl);
  const ts = stampNow();

  if (!baseUrl) {
    return { status: 'unavailable', reason: unavailableMessage, lastUpdated: ts };
  }

  const { headers, blockedDevToken } = buildAuthHeaders(options?.token, {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  });
  if (blockedDevToken) {
    return {
      status: 'error',
      isUnauthorized: true,
      message:
        'Development session token cannot authorize against a live API backend. Sign in with a live account.',
      lastUpdated: ts,
    };
  }

  const fetcher = options?.fetchImpl ?? fetch;
  try {
    const res = await fetcher(`${baseUrl}${path}`, {
      method,
      headers,
      body: JSON.stringify(body),
      signal: options?.signal,
    });
    if (res.status === 404 || res.status === 501) {
      return { status: 'unavailable', reason: unavailableMessage, lastUpdated: ts };
    }
    if (res.status === 401 || res.status === 403) {
      return {
        status: 'error',
        isUnauthorized: res.status === 401,
        message:
          res.status === 401
            ? 'Session authorization required or expired (HTTP 401). Please sign in again.'
            : 'Access denied by the backend API (HTTP 403).',
        lastUpdated: ts,
      };
    }
    if (!res.ok) {
      return {
        status: 'error',
        message: `Action failed with status ${res.status}.`,
        lastUpdated: ts,
      };
    }
    const data = (await res.json()) as TRes;
    return { status: 'ready', data, lastUpdated: ts };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Network error during request.',
      lastUpdated: ts,
    };
  }
}
