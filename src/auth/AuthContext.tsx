import React, { createContext, useContext } from 'react';
import type { AdminUser, PermissionAction, PermissionResource, PlatformRole } from '../types/auth';
import { hasPermission, ROLE_PRESETS } from './permissions';

interface AuthContextValue {
  user: AdminUser;
  can: (resource: PermissionResource, action?: PermissionAction) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialRole = 'super_admin',
}: {
  children: React.ReactNode;
  initialRole?: PlatformRole;
}) {
  const user = ROLE_PRESETS[initialRole];

  const can = (resource: PermissionResource, action: PermissionAction = 'view') =>
    hasPermission(initialRole, resource, action);

  return (
    <AuthContext.Provider value={{ user, can }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
