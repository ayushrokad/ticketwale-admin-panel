import { ENV_CONFIG } from '../config/envConfig';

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
  organizerBaseUrl: string;
  configErrors: string[];
  endpoints: Record<EndpointKey, ApiEndpointMetadata>;
}

const rawBase = ENV_CONFIG.apiBaseUrl;
const connected = ENV_CONFIG.apiBaseUrlConfigured;

export const API_CONFIG: ApiConfigStatus = {
  baseUrl: rawBase,
  baseUrlConfigured: connected,
  appEnv: ENV_CONFIG.appEnv,
  defaultCurrency: ENV_CONFIG.defaultCurrency,
  organizerBaseUrl: ENV_CONFIG.organizerApiBaseUrl,
  configErrors: ENV_CONFIG.configErrors,
  endpoints: {
    financials: {
      path: '/api/super-admin/dashboard/financials',
      documentedStatus: 'Financial ledger and collection totals source not connected.',
      connected,
    },
    orders: {
      path: '/api/super-admin/dashboard/orders',
      documentedStatus: 'Booking and payment verification data source not connected.',
      connected,
    },
    inventory: {
      path: '/api/super-admin/dashboard/inventory',
      documentedStatus: 'Cross-organization event and inventory summary not connected.',
      connected,
    },
    organizations: {
      path: '/api/super-admin/dashboard/organizations',
      documentedStatus: 'Organization directory summary source not connected.',
      connected,
    },
    customers: {
      path: '/api/super-admin/dashboard/customers',
      documentedStatus: 'Customer directory summary source not connected.',
      connected,
    },
    gates: {
      path: '/api/super-admin/dashboard/gates',
      documentedStatus: 'Gate entry and scan telemetry source not connected.',
      connected,
    },
    settlements: {
      path: '/api/super-admin/dashboard/settlements',
      documentedStatus: 'Refund and organizer payout ledger not connected.',
      connected,
    },
    activity: {
      path: '/api/super-admin/dashboard/activity',
      documentedStatus: 'Platform activity and alert stream not connected.',
      connected,
    },
    systemHealth: {
      path: '/api/super-admin/dashboard/health',
      documentedStatus: 'System health telemetry is not connected.',
      connected,
    },
  },
};
