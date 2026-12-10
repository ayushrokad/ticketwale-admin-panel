export type AppEnvironment = 'development' | 'staging' | 'production';
export type SupportedCurrency = 'INR' | 'USD' | 'AED';
export type AuthServiceMode =
  | 'backend_configured'
  | 'organizer_backend_configured'
  | 'dev_auth_enabled'
  | 'not_configured'
  | 'misconfigured';

export interface RawEnvLike {
  DEV?: boolean;
  PROD?: boolean;
  MODE?: string;
  VITEST?: string | boolean;
  VITE_APP_ENV?: string;
  VITE_API_BASE_URL?: string;
  VITE_ORGANIZER_API_BASE_URL?: string;
  VITE_DEFAULT_CURRENCY?: string;
  VITE_ENABLE_DEV_AUTH?: string;
}

export interface EnvironmentConfig {
  appEnv: AppEnvironment;
  isDev: boolean;
  isProd: boolean;
  isTest: boolean;
  apiBaseUrl: string;
  apiBaseUrlConfigured: boolean;
  apiBaseUrlError: string | null;
  organizerApiBaseUrl: string;
  organizerApiBaseUrlConfigured: boolean;
  organizerApiBaseUrlError: string | null;
  defaultCurrency: SupportedCurrency;
  devAuthEnabled: boolean;
  devPreviewDataEnabled: boolean;
  configErrors: string[];
}

export interface AuthServiceDescriptor {
  mode: AuthServiceMode;
  environment: AppEnvironment;
  isDevRuntime: boolean;
  isTestRuntime: boolean;
  apiBaseUrl: string;
  organizerApiBaseUrl: string;
  configErrors: string[];
  setupSummary: string;
}

export const DEFAULT_ORGANIZER_API_BASE_URL = 'https://ticketwale.live/api';

function normalizeEnvironmentName(raw: string | undefined, isDev: boolean): AppEnvironment {
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'development' || val === 'dev' || val === 'local') return 'development';
  if (val === 'staging' || val === 'stage' || val === 'preview') return 'staging';
  if (val === 'production' || val === 'prod') return 'production';
  return isDev ? 'development' : 'production';
}

function validateHttpBaseUrl(raw: string | undefined, varName: string): {
  value: string;
  error: string | null;
} {
  const trimmed = String(raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return { value: '', error: null };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        value: '',
        error: `${varName} must use http:// or https:// protocol (received "${trimmed}").`,
      };
    }
    return { value: parsed.toString().replace(/\/+$/, ''), error: null };
  } catch {
    return {
      value: '',
      error: `${varName} must be a valid URL including protocol, e.g. https://api.ticketwale.com (received "${trimmed}").`,
    };
  }
}

function normalizeCurrency(raw: string | undefined): SupportedCurrency {
  const candidate = String(raw ?? '').trim().toUpperCase();
  if (candidate === 'USD' || candidate === 'AED' || candidate === 'INR') {
    return candidate;
  }
  return 'INR';
}

function isTruthyFlag(raw: string | undefined): boolean {
  const normalized = String(raw ?? '').trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

/**
 * Pure resolver building validated environment configuration from Vite env vars.
 * Keeps testability deterministic and enforces hard separation between DEV-only
 * fallback features and production builds.
 */
export function resolveEnvironmentConfig(rawEnv?: RawEnvLike): EnvironmentConfig {
  const env = rawEnv ?? ((typeof import.meta !== 'undefined' ? import.meta.env : undefined) as RawEnvLike | undefined) ?? {};
  const isDev = Boolean(env.DEV);
  const isTest = Boolean(env.VITEST);
  const isProd = !isDev;
  const appEnv = normalizeEnvironmentName(env.VITE_APP_ENV, isDev);

  const apiUrlCheck = validateHttpBaseUrl(env.VITE_API_BASE_URL, 'VITE_API_BASE_URL');
  const orgUrlRaw = String(env.VITE_ORGANIZER_API_BASE_URL ?? '').trim();
  const orgUrlCheck = orgUrlRaw
    ? validateHttpBaseUrl(orgUrlRaw, 'VITE_ORGANIZER_API_BASE_URL')
    : { value: DEFAULT_ORGANIZER_API_BASE_URL, error: null };

  const configErrors: string[] = [];
  if (apiUrlCheck.error) configErrors.push(apiUrlCheck.error);
  if (orgUrlCheck.error) configErrors.push(orgUrlCheck.error);

  // Development authentication & synthetic preview fixtures are strictly gated to
  // Vite DEV runtime without Vitest and never enabled in production builds or when
  // a live VITE_API_BASE_URL backend is configured.
  const devAuthEnabled = isDev && !isTest && !apiUrlCheck.value && isTruthyFlag(env.VITE_ENABLE_DEV_AUTH);
  const devPreviewDataEnabled = isDev && !isTest && !apiUrlCheck.value;

  return {
    appEnv,
    isDev,
    isProd,
    isTest,
    apiBaseUrl: apiUrlCheck.value,
    apiBaseUrlConfigured: apiUrlCheck.value.length > 0,
    apiBaseUrlError: apiUrlCheck.error,
    organizerApiBaseUrl: orgUrlCheck.value || DEFAULT_ORGANIZER_API_BASE_URL,
    organizerApiBaseUrlConfigured: orgUrlRaw.length > 0 && !orgUrlCheck.error,
    organizerApiBaseUrlError: orgUrlCheck.error,
    defaultCurrency: normalizeCurrency(env.VITE_DEFAULT_CURRENCY),
    devAuthEnabled,
    devPreviewDataEnabled,
    configErrors,
  };
}

export const ENV_CONFIG: EnvironmentConfig = resolveEnvironmentConfig();

/**
 * Resolves the active authentication initialization descriptor cleanly without
 * making network calls or revealing credentials.
 */
export function getAuthServiceDescriptor(
  baseUrlOverride?: string,
  config: EnvironmentConfig = ENV_CONFIG
): AuthServiceDescriptor {
  if (baseUrlOverride !== undefined) {
    const overrideCheck = validateHttpBaseUrl(baseUrlOverride, 'apiBaseUrlOverride');
    if (overrideCheck.error) {
      return {
        mode: 'misconfigured',
        environment: config.appEnv,
        isDevRuntime: config.isDev,
        isTestRuntime: config.isTest,
        apiBaseUrl: '',
        organizerApiBaseUrl: config.organizerApiBaseUrl,
        configErrors: [overrideCheck.error],
        setupSummary: overrideCheck.error,
      };
    }
    if (overrideCheck.value) {
      return {
        mode: 'backend_configured',
        environment: config.appEnv,
        isDevRuntime: config.isDev,
        isTestRuntime: config.isTest,
        apiBaseUrl: overrideCheck.value,
        organizerApiBaseUrl: config.organizerApiBaseUrl,
        configErrors: [],
        setupSummary: `Backend API configured at ${overrideCheck.value}.`,
      };
    }
  }

  if (config.apiBaseUrlError || config.organizerApiBaseUrlError) {
    const allErrors = [config.apiBaseUrlError, config.organizerApiBaseUrlError].filter(
      (msg): msg is string => Boolean(msg)
    );
    return {
      mode: 'misconfigured',
      environment: config.appEnv,
      isDevRuntime: config.isDev,
      isTestRuntime: config.isTest,
      apiBaseUrl: '',
      organizerApiBaseUrl: config.organizerApiBaseUrl,
      configErrors: allErrors,
      setupSummary: allErrors.join(' '),
    };
  }

  if (config.apiBaseUrlConfigured) {
    return {
      mode: 'backend_configured',
      environment: config.appEnv,
      isDevRuntime: config.isDev,
      isTestRuntime: config.isTest,
      apiBaseUrl: config.apiBaseUrl,
      organizerApiBaseUrl: config.organizerApiBaseUrl,
      configErrors: [],
      setupSummary: `Backend authentication API configured at ${config.apiBaseUrl}.`,
    };
  }

  if (config.devAuthEnabled) {
    return {
      mode: 'dev_auth_enabled',
      environment: config.appEnv,
      isDevRuntime: config.isDev,
      isTestRuntime: config.isTest,
      apiBaseUrl: '',
      organizerApiBaseUrl: config.organizerApiBaseUrl,
      configErrors: [],
      setupSummary: 'Local development authentication mode is enabled (.env.local).',
    };
  }

  if (config.organizerApiBaseUrlConfigured) {
    return {
      mode: 'organizer_backend_configured',
      environment: config.appEnv,
      isDevRuntime: config.isDev,
      isTestRuntime: config.isTest,
      apiBaseUrl: '',
      organizerApiBaseUrl: config.organizerApiBaseUrl,
      configErrors: [],
      setupSummary: `Live Organizer API authentication configured at ${config.organizerApiBaseUrl}.`,
    };
  }

  return {
    mode: 'not_configured',
    environment: config.appEnv,
    isDevRuntime: config.isDev,
    isTestRuntime: config.isTest,
    apiBaseUrl: '',
    organizerApiBaseUrl: config.organizerApiBaseUrl,
    configErrors: [],
    setupSummary: config.isDev
      ? 'Authentication service is not configured. Configure VITE_API_BASE_URL in .env.local for backend login, or set VITE_ENABLE_DEV_AUTH=true with server-only DEV_AUTH_* credentials for offline preview.'
      : 'Authentication service is not configured for this build. Set VITE_API_BASE_URL to your Ticketwale backend URL and rebuild.',
  };
}

/**
 * Local one-click panel preview shortcuts are enabled strictly during local
 * Vite development when no live Super Admin API backend URL is configured.
 * Compiled out (`import.meta.env.DEV === false`) in production builds and `vite preview`.
 */
export function canUseLocalPanelShortcuts(
  baseUrlOverride?: string,
  config: EnvironmentConfig = ENV_CONFIG
): boolean {
  if (!import.meta.env.DEV || !config.isDev) return false;
  if (baseUrlOverride !== undefined && baseUrlOverride.trim() !== '') return false;
  if (config.apiBaseUrlConfigured) return false;
  return true;
}
