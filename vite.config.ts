import crypto from 'node:crypto';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

/**
 * Local development-only authentication middleware reading server-only .env
 * variables (ADMIN_DEMO_EMAIL / ADMIN_DEMO_PASSWORD without VITE_ prefix) so
 * credentials are never bundled into browser JavaScript.
 */
function localDevDemoAuthPlugin(): Plugin {
  return {
    name: 'ticketwale-local-dev-demo-auth',
    configureServer(server) {
      server.middlewares.use('/api/super-admin/auth/login', (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }
        const env = loadEnv(server.config.mode, process.cwd(), '');
        const demoEmail = (env.ADMIN_DEMO_EMAIL ?? '').trim().toLowerCase();
        const demoPassword = env.ADMIN_DEMO_PASSWORD ?? '';

        if (!demoEmail || !demoPassword) {
          res.statusCode = 501;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              message:
                'Local dev demo authentication is not configured in .env (ADMIN_DEMO_EMAIL / ADMIN_DEMO_PASSWORD).',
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
            const emailOk = crypto.timingSafeEqual(
              sha256(String(parsed.email ?? '').trim().toLowerCase()),
              sha256(demoEmail)
            );
            const pwOk = crypto.timingSafeEqual(
              sha256(String(parsed.password ?? '')),
              sha256(demoPassword)
            );
            res.setHeader('Content-Type', 'application/json');
            if (emailOk && pwOk) {
              res.statusCode = 200;
              res.end(JSON.stringify({ ok: true, role: 'super_admin', authMode: 'dev_env_preview' }));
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
