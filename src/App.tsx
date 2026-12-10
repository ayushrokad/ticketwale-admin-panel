import { useEffect } from 'react';
import { MotionProvider } from '@/components/motion';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/auth/AuthContext';
import { AppRoutes } from '@/app/router/AppRoutes';
import type { PlatformRole } from '@/types/auth';

export function App({
  initialRole = 'super_admin',
  initialAuthenticated,
  apiBaseUrlOverride,
  fetchImpl,
}: {
  initialRole?: PlatformRole;
  initialAuthenticated?: boolean;
  apiBaseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.removeAttribute('data-contrast');
  }, []);

  return (
    <MotionProvider>
      <BrowserRouter>
        <AuthProvider initialRole={initialRole} initialAuthenticated={initialAuthenticated}>
          <AppRoutes apiBaseUrlOverride={apiBaseUrlOverride} fetchImpl={fetchImpl} />
        </AuthProvider>
      </BrowserRouter>
    </MotionProvider>
  );
}
