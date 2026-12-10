import { describe, expect, it, vi } from 'vitest';
import {
  getAuthServiceDescriptor,
  resolveEnvironmentConfig,
} from '../config/envConfig';
import { performLoginRequest } from '../auth/authHelpers';
import {
  evaluateDevAuthRequest,
  resolveServerDevAuthConfig,
} from '../config/devAuthLogic';

describe('Centralized Environment Config & Cross-Machine Auth Safeguards', () => {
  it('handles clean checkout without VITE_API_BASE_URL or devCredentials files safely', async () => {
    const cleanDevEnv = resolveEnvironmentConfig({
      DEV: true,
      VITEST: false,
      VITE_API_BASE_URL: '',
      VITE_ENABLE_DEV_AUTH: 'false',
    });

    expect(cleanDevEnv.appEnv).toBe('development');
    expect(cleanDevEnv.apiBaseUrlConfigured).toBe(false);
    expect(cleanDevEnv.devAuthEnabled).toBe(false);
    expect(cleanDevEnv.devPreviewDataEnabled).toBe(true);
    expect(cleanDevEnv.configErrors).toEqual([]);

    const descriptor = getAuthServiceDescriptor(undefined, cleanDevEnv);
    expect(descriptor.mode).toBe('not_configured');

    const mockFetch = vi.fn();
    const outcome = await performLoginRequest({
      email: 'client@ticketwale.test',
      password: 'Password1!',
      rememberMe: false,
      envConfigOverride: cleanDevEnv,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(mockFetch).not.toHaveBeenCalled();
    expect(outcome.ok).toBe(false);
    expect(outcome.unavailable).toBe(true);
    expect(outcome.title).toBe('Authentication service unavailable');
    expect(outcome.message).toContain('VITE_API_BASE_URL');
    expect(outcome.message).toContain('VITE_ENABLE_DEV_AUTH=true');
  });

  it('never enables dev auth fallback in staging or production builds even if flag is set', () => {
    const prodAttempt = resolveEnvironmentConfig({
      DEV: false,
      PROD: true,
      VITEST: false,
      VITE_APP_ENV: 'production',
      VITE_ENABLE_DEV_AUTH: 'true',
      VITE_API_BASE_URL: '',
    });

    expect(prodAttempt.appEnv).toBe('production');
    expect(prodAttempt.devAuthEnabled).toBe(false);
    expect(prodAttempt.devPreviewDataEnabled).toBe(false);

    const stagingAttempt = resolveEnvironmentConfig({
      DEV: false,
      PROD: true,
      VITEST: false,
      VITE_APP_ENV: 'staging',
      VITE_ENABLE_DEV_AUTH: 'true',
      VITE_API_BASE_URL: 'https://staging-api.ticketwale.example/',
    });

    expect(stagingAttempt.appEnv).toBe('staging');
    expect(stagingAttempt.apiBaseUrl).toBe('https://staging-api.ticketwale.example');
    expect(stagingAttempt.devAuthEnabled).toBe(false);
    expect(getAuthServiceDescriptor(undefined, stagingAttempt).mode).toBe('backend_configured');
  });

  it('detects malformed VITE_API_BASE_URL explicitly before issuing network requests', async () => {
    const badEnv = resolveEnvironmentConfig({
      DEV: false,
      VITEST: false,
      VITE_API_BASE_URL: 'api.ticketwale.example:8080',
    });

    expect(badEnv.apiBaseUrlError).toMatch(/http:\/\/ or https:\/\/|valid URL/i);
    expect(badEnv.configErrors.length).toBeGreaterThan(0);

    const descriptor = getAuthServiceDescriptor(undefined, badEnv);
    expect(descriptor.mode).toBe('misconfigured');

    const mockFetch = vi.fn();
    const outcome = await performLoginRequest({
      email: 'admin@ticketwale.test',
      password: 'Password1!',
      rememberMe: false,
      envConfigOverride: badEnv,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(mockFetch).not.toHaveBeenCalled();
    expect(outcome.unavailable).toBe(true);
    expect(outcome.title).toBe('Authentication configuration error');
    expect(outcome.message).toContain('VITE_API_BASE_URL');
  });

  it('distinguishes backend 503 temporary outages from 404/501 endpoint mismatches', async () => {
    const backendEnv = resolveEnvironmentConfig({
      DEV: true,
      VITEST: false,
      VITE_API_BASE_URL: 'https://api.ticketwale.example',
      VITE_ENABLE_DEV_AUTH: 'true',
    });

    // Live VITE_API_BASE_URL always overrides local dev auth
    expect(backendEnv.devAuthEnabled).toBe(false);
    expect(getAuthServiceDescriptor(undefined, backendEnv).mode).toBe('backend_configured');

    const outageFetch = vi.fn(
      async () => new Response(JSON.stringify({ message: 'Bad Gateway' }), { status: 503 })
    );
    const outageOutcome = await performLoginRequest({
      email: 'admin@ticketwale.test',
      password: 'Password1!',
      rememberMe: false,
      envConfigOverride: backendEnv,
      fetchImpl: outageFetch as unknown as typeof fetch,
    });

    expect(outageOutcome.unavailable).toBe(true);
    expect(outageOutcome.title).toBe('Authentication service temporarily unavailable');
    expect(outageOutcome.message).not.toContain('DEV_AUTH');

    const notFoundFetch = vi.fn(
      async () => new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 })
    );
    const notFoundOutcome = await performLoginRequest({
      email: 'admin@ticketwale.test',
      password: 'Password1!',
      rememberMe: false,
      envConfigOverride: backendEnv,
      fetchImpl: notFoundFetch as unknown as typeof fetch,
    });

    expect(notFoundOutcome.unavailable).toBe(true);
    expect(notFoundOutcome.title).toBe('Authentication endpoint unavailable');
    expect(notFoundOutcome.message).toContain('https://api.ticketwale.example');
  });

  it('resolves isolated Vite dev middleware credentials safely without SSR file imports', () => {
    const disabled = resolveServerDevAuthConfig({});
    expect(disabled.devAuthEnabled).toBe(false);
    expect(disabled.accounts).toEqual([]);

    const disabledRes = evaluateDevAuthRequest(
      disabled,
      JSON.stringify({ email: 'a@b.com', password: 'pw' })
    );
    expect(disabledRes.status).toBe(501);
    expect(disabledRes.body.code).toBe('DEV_AUTH_DISABLED');

    const enabledNoAccounts = resolveServerDevAuthConfig({ VITE_ENABLE_DEV_AUTH: 'true' });
    const missingAccRes = evaluateDevAuthRequest(
      enabledNoAccounts,
      JSON.stringify({ email: 'a@b.com', password: 'pw' })
    );
    expect(missingAccRes.status).toBe(501);
    expect(missingAccRes.body.code).toBe('DEV_AUTH_NO_ACCOUNTS');

    const active = resolveServerDevAuthConfig({
      VITE_ENABLE_DEV_AUTH: 'true',
      DEV_AUTH_SUPER_ADMIN_EMAIL: 'sa@ticketwale.test',
      DEV_AUTH_SUPER_ADMIN_PASSWORD: 'TestOnlyPassword1',
      DEV_AUTH_ORGANIZER_EMAIL: 'org@ticketwale.test',
      DEV_AUTH_ORGANIZER_PASSWORD: 'OrgOnlyPassword1',
    });

    const wrongPw = evaluateDevAuthRequest(
      active,
      JSON.stringify({ email: 'sa@ticketwale.test', password: 'wrong' })
    );
    expect(wrongPw.status).toBe(401);

    const orgOk = evaluateDevAuthRequest(
      active,
      JSON.stringify({ email: 'ORG@ticketwale.test', password: 'OrgOnlyPassword1' })
    );
    expect(orgOk.status).toBe(200);
    expect(orgOk.body.role).toBe('organizer');
    expect(orgOk.body.token).toBe('dev-local-organizer-token');
  });
});
