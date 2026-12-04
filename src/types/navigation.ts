import type { PermissionResource } from './auth';

export type NavCategory =
  | 'Overview'
  | 'Business'
  | 'Finance'
  | 'Operations'
  | 'Insights'
  | 'Administration';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  category: NavCategory;
  resource: PermissionResource;
  implemented: boolean;
  moduleNumber: string;
  description: string;
}
