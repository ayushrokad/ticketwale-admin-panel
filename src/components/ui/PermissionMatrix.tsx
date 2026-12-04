import type { PermissionAction, PermissionResource } from '../../types/auth';
import { Checkbox } from './controls/Checkbox';

export interface PermissionMatrixModule {
  resource: PermissionResource;
  label: string;
  actions: PermissionAction[];
}

export const PERMISSION_MODULES: PermissionMatrixModule[] = [
  { resource: 'dashboard', label: 'Main Dashboard', actions: ['view', 'sensitive', 'export'] },
  { resource: 'live_activity', label: 'Live Activity', actions: ['view', 'export'] },
  { resource: 'alerts', label: 'Alerts Center', actions: ['view', 'edit', 'manage'] },
  { resource: 'organizations', label: 'Organizations', actions: ['view', 'create', 'edit', 'manage', 'sensitive', 'export'] },
  { resource: 'events', label: 'Events', actions: ['view', 'create', 'edit', 'manage', 'export'] },
  { resource: 'customers', label: 'Customers', actions: ['view', 'edit', 'sensitive', 'export'] },
  { resource: 'orders', label: 'Bookings & Orders', actions: ['view', 'export', 'sensitive', 'manage'] },
  { resource: 'tickets', label: 'Tickets & Inventory', actions: ['view', 'export', 'manage'] },
  { resource: 'finance', label: 'Financial Management', actions: ['view', 'edit', 'manage', 'reconcile', 'sensitive', 'export'] },
  { resource: 'team', label: 'Platform Team', actions: ['view', 'create', 'edit', 'manage'] },
  { resource: 'gates', label: 'Gate Operations', actions: ['view', 'manage', 'export'] },
  { resource: 'support', label: 'Support & Chats', actions: ['view', 'edit', 'manage'] },
  { resource: 'notifications', label: 'Notifications', actions: ['view', 'create', 'manage', 'export'] },
  { resource: 'analytics', label: 'Platform Analytics', actions: ['view', 'export'] },
  { resource: 'reports', label: 'Reports & Exports', actions: ['view', 'create', 'export', 'manage'] },
  { resource: 'roles', label: 'Roles & Permissions', actions: ['view', 'create', 'edit', 'manage'] },
];

const ACTION_LABELS: Record<PermissionAction, string> = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  manage: 'Manage',
  reconcile: 'Reconcile',
  sensitive: 'Sensitive / Financial',
  export: 'Export',
};

export function PermissionMatrix({
  matrix,
  readOnly = false,
  onToggle,
}: {
  matrix: Partial<Record<PermissionResource, PermissionAction[]>>;
  readOnly?: boolean;
  onToggle?: (resource: PermissionResource, action: PermissionAction) => void;
}) {
  return (
    <div className="tw-table-wrap">
      <table className="tw-table" aria-label="Module permission matrix">
        <thead>
          <tr>
            <th>Module</th>
            <th>Capabilities</th>
          </tr>
        </thead>
        <tbody>
          {PERMISSION_MODULES.map((mod) => {
            const granted = matrix[mod.resource] ?? [];
            return (
              <tr key={mod.resource}>
                <td>
                  <strong>{mod.label}</strong>
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                    {mod.actions.map((act) => {
                      const checked = granted.includes(act);
                      return (
                        <Checkbox
                          key={act}
                          checked={checked}
                          disabled={readOnly}
                          label={<span className="type-footnote" style={{ color: 'var(--text-primary)' }}>{ACTION_LABELS[act]}</span>}
                          onChange={() => onToggle?.(mod.resource, act)}
                        />
                      );
                    })}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
