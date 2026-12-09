import type { ModuleFilterField } from '@/components/ui/ModuleFilterBar';
import type { SubNavTabItem } from '@/components/ui/SubNavTabs';
import type { CurrencyCode, FinancialSeriesPoint } from '@/types/dashboard';
import type {
  CollectionModelConfigRecord,
  CommissionRuleRecord,
  FinanceTransactionRecord,
  OrganizerBalanceRecord,
  PayoutRecord,
  ReconciliationRecord,
  RefundRecord,
  SettlementRecord,
} from '@/types/entities';

export type FinanceSection =
  | 'overview'
  | 'transactions'
  | 'collection-models'
  | 'commissions'
  | 'balances'
  | 'refunds'
  | 'payouts'
  | 'settlements'
  | 'reconciliation'
  | 'settings';

export interface FinanceResponse {
  overview?: {
    gmv?: number | null;
    platformCollectedCash?: number | null;
    organizerCollectedValue?: number | null;
    platformRevenue?: number | null;
    commissionAssessed?: number | null;
    commissionCollected?: number | null;
    commissionReceivable?: number | null;
    organizerNetPayable?: number | null;
    pendingRefunds?: number | null;
    completedRefunds?: number | null;
    pendingPayouts?: number | null;
    completedPayouts?: number | null;
    outstandingSettlement?: number | null;
    averageOrderValue?: number | null;
    paymentSuccessRatePct?: number | null;
    discounts?: number | null;
    gatewayCharges?: number | null;
    taxesCollected?: number | null;
    platformCollectionCount?: number | null;
    organizerCollectionCount?: number | null;
    eventOverrideCount?: number | null;
    series?: FinancialSeriesPoint[];
  };
  transactions: FinanceTransactionRecord[];
  collectionModels: CollectionModelConfigRecord[];
  commissionRules: CommissionRuleRecord[];
  balances: OrganizerBalanceRecord[];
  refunds: RefundRecord[];
  payouts: PayoutRecord[];
  settlements: SettlementRecord[];
  reconciliation: ReconciliationRecord[];
  settings?: {
    defaultCollectionModel: 'platform' | 'organizer';
    settlementCycle: string;
    defaultCurrency: CurrencyCode;
    lastUpdatedBy: string;
    effectiveFrom: string;
  };
}

export const VALID_FINANCE_SECTIONS: FinanceSection[] = [
  'overview',
  'transactions',
  'collection-models',
  'commissions',
  'balances',
  'refunds',
  'payouts',
  'settlements',
  'reconciliation',
  'settings',
];

export const FINANCE_FILTER_FIELDS: ModuleFilterField[] = [
  {
    key: 'collectionModel',
    label: 'Collection model',
    type: 'select',
    options: [
      { value: 'platform', label: 'Platform (Model A)' },
      { value: 'organizer', label: 'Organizer (Model B)' },
    ],
  },
  { key: 'organization', label: 'Organization', type: 'text', placeholder: 'Organization name' },
  { key: 'event', label: 'Event', type: 'text', placeholder: 'Event name' },
  { key: 'provider', label: 'Provider', type: 'text', placeholder: 'Razorpay, Stripe...' },
  {
    key: 'currency',
    label: 'Currency',
    type: 'select',
    options: [
      { value: 'INR', label: 'INR (₹)' },
      { value: 'USD', label: 'USD ($)' },
      { value: 'AED', label: 'AED (د.إ)' },
    ],
  },
  { key: 'dateFrom', label: 'From date', type: 'date' },
];

export const FINANCE_TABS: SubNavTabItem<FinanceSection>[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'collection-models', label: 'Collection Models' },
  { id: 'commissions', label: 'Commissions & Fees' },
  { id: 'balances', label: 'Organizer Balances' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'payouts', label: 'Payouts' },
  { id: 'settlements', label: 'Settlements' },
  { id: 'reconciliation', label: 'Reconciliation' },
  { id: 'settings', label: 'Financial Settings' },
];
