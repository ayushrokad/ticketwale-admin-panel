export interface ServerDevAccount {
  email: string;
  password: string;
  role: string;
}

export interface ServerDevAuthConfig {
  devAuthEnabled: boolean;
  accounts: ServerDevAccount[];
}

const ROLE_ENV_PAIRS: ReadonlyArray<{
  role: string;
  emailKey: string;
  passwordKey: string;
}> = [
  { role: 'super_admin', emailKey: 'DEV_AUTH_SUPER_ADMIN_EMAIL', passwordKey: 'DEV_AUTH_SUPER_ADMIN_PASSWORD' },
  { role: 'organizer', emailKey: 'DEV_AUTH_ORGANIZER_EMAIL', passwordKey: 'DEV_AUTH_ORGANIZER_PASSWORD' },
  { role: 'admin', emailKey: 'DEV_AUTH_ADMIN_EMAIL', passwordKey: 'DEV_AUTH_ADMIN_PASSWORD' },
  { role: 'sub_admin', emailKey: 'DEV_AUTH_SUB_ADMIN_EMAIL', passwordKey: 'DEV_AUTH_SUB_ADMIN_PASSWORD' },
  { role: 'gate_staff', emailKey: 'DEV_AUTH_GATE_STAFF_EMAIL', passwordKey: 'DEV_AUTH_GATE_STAFF_PASSWORD' },
];

function constantTimeStringCompare(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let mismatch = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const codeA = i < a.length ? a.charCodeAt(i) : 0;
    const codeB = i < b.length ? b.charCodeAt(i) : 0;
    mismatch |= codeA ^ codeB;
  }
  return mismatch === 0;
}

/**
 * Resolves development-only authentication settings strictly from server-side
 * environment variables (never bundled into client JS and never requiring any
 * gitignored TypeScript credential files).
 */
export function resolveServerDevAuthConfig(
  env: Record<string, string | undefined>
): ServerDevAuthConfig {
  const devAuthFlag = String(env.VITE_ENABLE_DEV_AUTH ?? '').trim().toLowerCase();
  const devAuthEnabled = devAuthFlag === 'true' || devAuthFlag === '1' || devAuthFlag === 'yes';

  if (!devAuthEnabled) {
    return { devAuthEnabled: false, accounts: [] };
  }

  const accounts: ServerDevAccount[] = [];
  for (const spec of ROLE_ENV_PAIRS) {
    const email = String(env[spec.emailKey] ?? '').trim().toLowerCase();
    const password = String(env[spec.passwordKey] ?? '');
    if (!email || !password) continue;
    if (!accounts.some((existing) => existing.email === email)) {
      accounts.push({ email, password, role: spec.role });
    }
  }

  return { devAuthEnabled: true, accounts };
}

export function evaluateDevAuthRequest(
  config: ServerDevAuthConfig,
  rawBody: string,
  timingEqual: (a: string, b: string) => boolean = constantTimeStringCompare
): { status: number; body: Record<string, unknown> } {
  if (!config.devAuthEnabled) {
    return {
      status: 501,
      body: {
        code: 'DEV_AUTH_DISABLED',
        message:
          'Local development authentication is disabled. Set VITE_ENABLE_DEV_AUTH=true and server-only DEV_AUTH_* credentials in .env.local, or configure VITE_API_BASE_URL.',
      },
    };
  }

  if (config.accounts.length === 0) {
    return {
      status: 501,
      body: {
        code: 'DEV_AUTH_NO_ACCOUNTS',
        message:
          'VITE_ENABLE_DEV_AUTH=true is set, but no DEV_AUTH_* accounts are configured in .env.local.',
      },
    };
  }

  try {
    const parsed = JSON.parse(rawBody || '{}') as { email?: string; password?: string };
    const submittedEmail = String(parsed.email ?? '').trim().toLowerCase();
    const submittedPassword = String(parsed.password ?? '');

    const matched = config.accounts.find(
      (acc) =>
        timingEqual(submittedEmail, acc.email) &&
        timingEqual(submittedPassword, acc.password)
    );

    if (matched) {
      return {
        status: 200,
        body: {
          ok: true,
          role: matched.role,
          email: matched.email,
          token: `dev-local-${matched.role}-token`,
          authMode: 'dev_env_preview',
        },
      };
    }

    return {
      status: 401,
      body: { message: 'Invalid email or password.' },
    };
  } catch {
    return {
      status: 400,
      body: { message: 'Malformed authentication request.' },
    };
  }
}
