export interface ApiEndpointMetadata {
  path: string;
  documentedStatus: string;
  connected: boolean;
}

export type EndpointKey =
  | 'financials'
  | 'orders'
  | 'inventory'
  | 'organizations'
  | 'customers'
  | 'gates'
  | 'settlements'
  | 'activity'
  | 'systemHealth';

export interface ApiConfigStatus {
  baseUrl: string;
  baseUrlConfigured: boolean;
  appEnv: string;
  defaultCurrency: 'INR' | 'USD' | 'AED';
  endpoints: Record<EndpointKey, ApiEndpointMetadata>;
}

const env = import.meta.env ?? {};
const rawBase = String(env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

export const API_CONFIG: ApiConfigStatus = {
  baseUrl: rawBase,
  baseUrlConfigured: rawBase.length > 0,
  appEnv: String(env.VITE_APP_ENV || 'production'),
  defaultCurrency: (['INR', 'USD', 'AED'].includes(String(env.VITE_DEFAULT_CURRENCY))
    ? env.VITE_DEFAULT_CURRENCY
    : 'INR') as 'INR' | 'USD' | 'AED',
  endpoints: {
    financials: {
      path: '/api/super-admin/dashboard/financials',
      documentedStatus: 'Financial ledger and collection totals source not connected.',
      connected: rawBase.length > 0,
    },
    orders: {
      path: '/api/super-admin/dashboard/orders',
      documentedStatus: 'Booking and payment verification data source not connected.',
      connected: rawBase.length > 0,
    },
    inventory: {
      path: '/api/super-admin/dashboard/inventory',
      documentedStatus: 'Cross-organization event and inventory summary not connected.',
      connected: rawBase.length > 0,
    },
    organizations: {
      path: '/api/super-admin/dashboard/organizations',
      documentedStatus: 'Organization directory summary source not connected.',
      connected: rawBase.length > 0,
    },
    customers: {
      path: '/api/super-admin/dashboard/customers',
      documentedStatus: 'Customer directory summary source not connected.',
      connected: rawBase.length > 0,
    },
    gates: {
      path: '/api/super-admin/dashboard/gates',
      documentedStatus: 'Gate entry and scan telemetry source not connected.',
      connected: rawBase.length > 0,
    },
    settlements: {
      path: '/api/super-admin/dashboard/settlements',
      documentedStatus: 'Refund and organizer payout ledger not connected.',
      connected: rawBase.length > 0,
    },
    activity: {
      path: '/api/super-admin/dashboard/activity',
      documentedStatus: 'Platform activity and alert stream not connected.',
      connected: rawBase.length > 0,
    },
    systemHealth: {
      path: '/api/super-admin/dashboard/health',
      documentedStatus: 'System health telemetry is not connected.',
      connected: rawBase.length > 0,
    },
  },
};
