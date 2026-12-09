import crypto from 'node:crypto';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function timingSafeMatch(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

function normalizeDevRole(rawRole: string): string {
  const clean = rawRole.trim().toLowerCase().replace(/[\s-]+/g, '_');
  return clean || 'super_admin';
}

/**
 * Local development-only authentication middleware reading server-only .env
 * variables (ADMIN_DEMO_EMAIL / ADMIN_DEMO_PASSWORD) or gitignored
 * src/config/devCredentials.local.ts during Vite dev without bundling secrets
 * into browser JavaScript.
 */
function localDevDemoAuthPlugin(): Plugin {
  return {
    name: 'ticketwale-local-dev-demo-auth',
    configureServer(server) {
      server.middlewares.use('/api/super-admin/auth/login', async (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }
        const env = loadEnv(server.config.mode, process.cwd(), '');
        const fallbackEmail = (env.ADMIN_DEMO_EMAIL ?? '').trim().toLowerCase();
        const fallbackPassword = env.ADMIN_DEMO_PASSWORD ?? '';

        const configuredAccounts: Array<{ email: string; password: string; role: string }> = [];
        try {
          const mod = await server.ssrLoadModule('/src/config/devCredentials.local.ts');
          const accounts = mod?.DEV_TEST_ACCOUNTS as
            | Record<string, { role?: string; email?: string; password?: string }>
            | undefined;
          if (accounts && typeof accounts === 'object') {
            for (const entry of Object.values(accounts)) {
              const e = String(entry?.email ?? '').trim().toLowerCase();
              const p = String(entry?.password ?? '');
              const r = normalizeDevRole(String(entry?.role ?? 'super_admin'));
              if (e && p) configuredAccounts.push({ email: e, password: p, role: r });
            }
          }
        } catch {
          // Optional gitignored devCredentials.local.ts not present
        }

        if (fallbackEmail && fallbackPassword) {
          const alreadyListed = configuredAccounts.some((acc) => acc.email === fallbackEmail);
          if (!alreadyListed) {
            configuredAccounts.push({
              email: fallbackEmail,
              password: fallbackPassword,
              role: 'super_admin',
            });
          }
        }

        if (configuredAccounts.length === 0) {
          res.statusCode = 501;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              message:
                'Local dev demo authentication is not configured in .env (ADMIN_DEMO_EMAIL / ADMIN_DEMO_PASSWORD) or devCredentials.local.ts.',
            })
          );
          return;
        }

        let rawBody = '';
        req.on('data', (chunk) => {
          rawBody += String(chunk);
        });
        req.on('end', () => {
          try {
            const parsed = JSON.parse(rawBody || '{}') as { email?: string; password?: string };
            const submittedEmail = String(parsed.email ?? '').trim().toLowerCase();
            const submittedPassword = String(parsed.password ?? '');

            const matched = configuredAccounts.find(
              (acc) =>
                timingSafeMatch(submittedEmail, acc.email) &&
                timingSafeMatch(submittedPassword, acc.password)
            );

            res.setHeader('Content-Type', 'application/json');
            if (matched) {
              res.statusCode = 200;
              res.end(
                JSON.stringify({
                  ok: true,
                  role: matched.role,
                  email: matched.email,
                  token: `dev-local-${matched.role}-token`,
                  authMode: 'dev_env_preview',
                })
              );
            } else {
              res.statusCode = 401;
              res.end(JSON.stringify({ message: 'Invalid email or password.' }));
            }
          } catch {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ message: 'Malformed authentication request.' }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localDevDemoAuthPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 3000,
    strictPort: false,
  },
  preview: {
    port: 3000,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
