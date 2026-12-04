import React from 'react';
import type { PermissionAction, PermissionResource } from '../types/auth';
import { useAuth } from './AuthContext';
import { PermissionDeniedState } from '../components/ui/StateViews';

interface ProtectedRouteProps {
  resource: PermissionResource;
  action?: PermissionAction;
  children: React.ReactNode;
}

export function ProtectedRoute({ resource, action = 'view', children }: ProtectedRouteProps) {
  const { can, user } = useAuth();
  if (!can(resource, action)) {
    return (
      <PermissionDeniedState
        roleLabel={user.roleLabel}
        resource={resource}
      />
    );
  }
  return <>{children}</>;
}
