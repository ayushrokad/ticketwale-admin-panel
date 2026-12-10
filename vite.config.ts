import crypto from 'node:crypto';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import {
  evaluateDevAuthRequest,
  resolveServerDevAuthConfig,
} from './src/config/devAuthLogic';

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function timingSafeMatch(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

/**
 * Isolated Vite dev-server-only authentication middleware. Never registered for
 * `vite preview` or production builds, and requires explicit VITE_ENABLE_DEV_AUTH=true.
 */
function localDevDemoAuthPlugin(): Plugin {
  return {
    name: 'ticketwale-local-dev-demo-auth',
    configureServer(server) {
      server.middlewares.use('/api/super-admin/auth/config-status', (req, res, next) => {
        if (req.method !== 'GET') {
          next();
          return;
        }
        const envDir = server.config.envDir || server.config.root || process.cwd();
        const env = { ...loadEnv(server.config.mode, envDir, ''), ...process.env };
        const config = resolveServerDevAuthConfig(env);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            devAuthEnabled: config.devAuthEnabled,
            configuredAccountCount: config.accounts.length,
          })
        );
      });

      server.middlewares.use('/api/super-admin/auth/login', (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }
        const envDir = server.config.envDir || server.config.root || process.cwd();
        const env = { ...loadEnv(server.config.mode, envDir, ''), ...process.env };
        const config = resolveServerDevAuthConfig(env);

        let rawBody = '';
        req.on('data', (chunk) => {
          rawBody += String(chunk);
        });
        req.on('end', () => {
          const outcome = evaluateDevAuthRequest(config, rawBody, timingSafeMatch);
          res.statusCode = outcome.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(outcome.body));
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
