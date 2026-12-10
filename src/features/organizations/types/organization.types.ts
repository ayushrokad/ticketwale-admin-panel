import type { ModuleFilterField } from '@/components/ui/ModuleFilterBar';
import type { OrganizationRecord } from '@/types/entities';

export interface OrganizationsApiResponse {
  summary?: {
    total?: number | null;
    active?: number | null;
    withoutEvents?: number | null;
    suspended?: number | null;
  };
  items: OrganizationRecord[];
}

export interface OrgTeamMemberRow {
  memberId: string;
  name: string;
  role: string;
  email: string;
  phoneMasked: string;
  status: string;
  invitationStatus?: string;
  scope?: string;
  assignedEvents: number;
  createdDate: string;
}

export type OrgDetailTab =
  | 'overview'
  | 'events'
  | 'financials'
  | 'team'
  | 'bookings'
  | 'activity'
  | 'configuration';

export const ORGANIZATION_FILTER_FIELDS: ModuleFilterField[] = [
  {
    key: 'accountStatus',
    label: 'Account status',
    type: 'select',
    options: [
      { value: 'Active', label: 'Active' },
      { value: 'Inactive', label: 'Inactive' },
      { value: 'Suspended', label: 'Suspended' },
    ],
  },
  {
    key: 'collectionModel',
    label: 'Collection model',
    type: 'select',
    options: [
      { value: 'platform', label: 'Platform (Model A)' },
      { value: 'organizer', label: 'Organizer (Model B)' },
    ],
  },
  {
    key: 'financialConfigStatus',
    label: 'Financial config',
    type: 'select',
    options: [
      { value: 'Configured', label: 'Configured' },
      { value: 'Needs Configuration', label: 'Needs Configuration' },
    ],
  },
  {
    key: 'hasEvents',
    label: 'Event activity',
    type: 'select',
    options: [
      { value: 'with_events', label: 'With events' },
      { value: 'without_events', label: 'Without events' },
    ],
  },
  { key: 'country', label: 'Country', type: 'text', placeholder: 'Filter country' },
  { key: 'state', label: 'State', type: 'text', placeholder: 'Filter state' },
  { key: 'city', label: 'City', type: 'text', placeholder: 'Filter city' },
  { key: 'regDateFrom', label: 'Registered from', type: 'date' },
];
