import { useEffect, useMemo, useState } from 'react';
import { Download, Plus, ShieldCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { canViewFinancialAmounts } from '../auth/permissions';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ChartCard } from '../components/ui/ChartCard';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { FormField } from '../components/ui/FormField';
import { DatePicker, RadioGroup, TextField } from '../components/ui/controls';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SubNavTabs, type SubNavTabItem } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { useToast } from '../components/ui/Toast';
import { MultiLineFinancialChart } from '../charts/MultiLineFinancialChart';
import { deriveFinanceOverview } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { mutateApiResource } from '../services/apiClient';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import type { CurrencyCode, FinancialSeriesPoint } from '../types/dashboard';
import type {
  CollectionModelConfigRecord,
  CommissionRuleRecord,
  FinanceTransactionRecord,
  OrganizerBalanceRecord,
  PayoutRecord,
  ReconciliationRecord,
  RefundRecord,
  SettlementRecord,
} from '../types/entities';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatCurrency, formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

type FinanceSection =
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

interface FinanceResponse {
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

const VALID_SECTIONS: FinanceSection[] = [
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

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'collectionModel', label: 'Collection model', type: 'select', options: [{ value: 'platform', label: 'Platform (Model A)' }, { value: 'organizer', label: 'Organizer (Model B)' }] },
  { key: 'organization', label: 'Organization', type: 'text', placeholder: 'Organization name' },
  { key: 'event', label: 'Event', type: 'text', placeholder: 'Event name' },
  { key: 'provider', label: 'Provider', type: 'text', placeholder: 'Razorpay, Stripe...' },
  { key: 'currency', label: 'Currency', type: 'select', options: [{ value: 'INR', label: 'INR (₹)' }, { value: 'USD', label: 'USD ($)' }, { value: 'AED', label: 'AED (د.إ)' }] },
  { key: 'dateFrom', label: 'From date', type: 'date' },
];

export function FinancialManagementPage() {
  const { section } = useParams<{ section?: string }>();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const { pushToast } = useToast();

  const canSeeMoney = canViewFinancialAmounts(user.role);
  const canExport = can('finance', 'export');
  const canManage = can('finance', 'manage');
  const canReconcile = can('finance', 'reconcile');

  const initialSection: FinanceSection = VALID_SECTIONS.includes(section as FinanceSection)
    ? (section as FinanceSection)
    : 'overview';

  const [activeTab, setActiveTab] = useState<FinanceSection>(initialSection);
  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedDetail, setSelectedDetail] = useState<{ title: string; fields: Array<[string, string]> } | null>(null);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideForm, setOverrideForm] = useState({ organizationName: '', eventTitle: '', model: 'platform' as 'platform' | 'organizer', effectiveFrom: '' });
  const [overrideErr, setOverrideErr] = useState('');
  const [confirmAction, setConfirmAction] = useState<{ title: string; desc: string; run: () => Promise<void> } | null>(null);

  useEffect(() => {
    if (section && VALID_SECTIONS.includes(section as FinanceSection)) {
      setActiveTab(section as FinanceSection);
    }
  }, [section]);

  const currency = (filterVals.currency || 'INR') as CurrencyCode;

  const res = useAsyncResource<FinanceResponse>(
    '/api/super-admin/finance',
    { ...filterVals, section: activeTab, q: search },
    'Financial ledger and settlement services are not connected.',
    {
      transactions: [],
      collectionModels: [],
      commissionRules: [],
      balances: [],
      refunds: [],
      payouts: [],
      settlements: [],
      reconciliation: [],
    }
  );

  function switchTab(next: FinanceSection) {
    setActiveTab(next);
    setSearch('');
    navigate(next === 'overview' ? '/financial-management' : `/financial-management/${next}`);
  }

  useEffect(() => {
    if (res.status !== 'ready') return;
    registerSearchableRecords([
      ...(res.data?.transactions ?? []).map((t) => ({
        id: t.txnRef,
        category: 'Transactions' as const,
        title: `${t.organizerName} · ${t.eventTitle}`,
        identifier: t.txnRef,
        meta: `${t.status} · ${t.currency}`,
        path: '/financial-management/transactions',
      })),
      ...(res.data?.refunds ?? []).map((r) => ({
        id: r.refundRef,
        category: 'Refunds' as const,
        title: `${r.organizerName} · ${r.eventTitle}`,
        identifier: r.refundRef,
        meta: `${r.status} · ${r.currency}`,
        path: '/financial-management/refunds',
      })),
      ...(res.data?.payouts ?? []).map((p) => ({
        id: p.payoutRef,
        category: 'Payouts' as const,
        title: p.organizationName,
        identifier: p.payoutRef,
        meta: `${p.status} · ${p.currency}`,
        path: '/financial-management/payouts',
      })),
    ]);
  }, [res.data, res.status]);

  const derivedFinance = useMemo(() => {
    if (res.status !== 'ready') return null;
    return deriveFinanceOverview({
      transactions: res.data?.transactions ?? [],
      refunds: res.data?.refunds ?? [],
      payouts: res.data?.payouts ?? [],
      currency,
    });
  }, [currency, res.data?.payouts, res.data?.refunds, res.data?.transactions, res.status]);

  const overviewSeries = useMemo(() => {
    if ((res.data?.overview?.series?.length ?? 0) > 0) return res.data?.overview?.series ?? [];
    return derivedFinance?.series ?? [];
  }, [derivedFinance?.series, res.data?.overview?.series]);

  const overviewKpis: SimpleKpiMetric[] = useMemo(() => {
    const o = res.data?.overview;
    const d = derivedFinance;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const metric = (id: string, label: string, val: number | null | undefined): SimpleKpiMetric => ({
      id,
      label,
      value: !canSeeMoney ? null : val !== undefined && val !== null ? formatCurrency(val, currency, true) : null,
      status: !canSeeMoney ? 'restricted' : isErr ? 'error' : !isOk || val === undefined || val === null ? 'unavailable' : 'ready',
    });

    return [
      metric('gmv', 'GMV', pick(o?.gmv, d?.gmv)),
      metric('plat_cash', 'Platform-Collected Cash (A)', pick(o?.platformCollectedCash, d?.platformCollectedCash)),
      metric('org_val', 'Organizer-Collected Value (B)', pick(o?.organizerCollectedValue, d?.organizerCollectedValue)),
      metric('plat_rev', 'Platform Revenue', o?.platformRevenue),
      metric('comm_ass', 'Commission Assessed', o?.commissionAssessed),
      metric('comm_col', 'Commission Collected', o?.commissionCollected),
      metric('comm_rec', 'Commission Receivable', o?.commissionReceivable),
      metric('org_pay', 'Organizer Net Payable', o?.organizerNetPayable),
      metric('pend_ref', 'Pending Refunds', pick(o?.pendingRefunds, d?.pendingRefunds)),
      metric('comp_ref', 'Completed Refunds', pick(o?.completedRefunds, d?.completedRefunds)),
      metric('pend_pay', 'Pending Payouts', pick(o?.pendingPayouts, d?.pendingPayouts)),
      metric('comp_pay', 'Completed Payouts', pick(o?.completedPayouts, d?.completedPayouts)),
    ];
  }, [res.data, res.status, canSeeMoney, currency, derivedFinance]);

  const tabs: SubNavTabItem<FinanceSection>[] = [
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

  const txnColumns: TableColumn<FinanceTransactionRecord>[] = [
    { key: 'ref', header: 'TXN Ref', sortValue: (r) => r.txnRef, render: (r) => <span className="mono">{r.txnRef}</span> },
    { key: 'bref', header: 'Booking Ref', render: (r) => <span className="mono">{r.bookingRef}</span> },
    { key: 'cust', header: 'Customer', render: (r) => r.customerMasked },
    { key: 'org', header: 'Organization / Event', render: (r) => <div><strong>{r.organizerName}</strong><div className="type-footnote">{r.eventTitle}</div></div> },
    { key: 'model', header: 'Model', render: (r) => <StatusBadge tone={r.collectionModel === 'platform' ? 'info' : 'neutral'} label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'} /> },
    { key: 'prov', header: 'Provider', render: (r) => r.provider },
    { key: 'gross', header: 'Gross Amount', align: 'right', sortValue: (r) => r.grossAmount, render: (r) => (canSeeMoney ? formatCurrency(r.grossAmount, r.currency) : '••••') },
    { key: 'fees', header: 'Fees / Tax', align: 'right', defaultHidden: true, render: (r) => (canSeeMoney && r.fees !== null ? formatCurrency(r.fees, r.currency) : '—') },
    { key: 'net', header: 'Net Amount', align: 'right', render: (r) => (canSeeMoney && r.netAmount !== null ? formatCurrency(r.netAmount, r.currency) : '—') },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'payment')} label={r.status} /> },
    { key: 'dt', header: 'Date', sortValue: (r) => r.date, render: (r) => r.date },
  ];

  const modelColumns: TableColumn<CollectionModelConfigRecord>[] = [
    { key: 'org', header: 'Organization', render: (r) => <strong>{r.organizationName}</strong> },
    { key: 'evt', header: 'Event Override', render: (r) => r.eventOverrideTitle ?? 'All Events (Org Default)' },
    { key: 'mod', header: 'Effective Model', render: (r) => <StatusBadge tone={r.effectiveModel === 'platform' ? 'info' : 'neutral'} label={r.effectiveModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'} /> },
    { key: 'inh', header: 'Source', render: (r) => r.inheritance },
    { key: 'prov', header: 'Provider', render: (r) => r.provider },
    { key: 'eff', header: 'Effective Period', render: (r) => `${r.effectiveFrom} → ${r.effectiveUntil ?? 'Ongoing'}` },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'organization')} label={r.status} /> },
    { key: 'by', header: 'Updated By', render: (r) => `${r.updatedBy} (${r.lastUpdated})` },
  ];

  const commissionColumns: TableColumn<CommissionRuleRecord>[] = [
    { key: 'ref', header: 'Rule Ref', render: (r) => <span className="mono">{r.ruleRef}</span> },
    { key: 'name', header: 'Rule Name', render: (r) => <strong>{r.ruleName}</strong> },
    { key: 'scope', header: 'Org / Event Scope', render: (r) => r.scope },
    { key: 'type', header: 'Type', render: (r) => r.commissionType },
    { key: 'rate', header: 'Rate / Value', align: 'right', render: (r) => r.rateDisplay },
    { key: 'fee', header: 'Service Fee', render: (r) => r.feeType },
    { key: 'eff', header: 'Effective Date', render: (r) => r.effectiveDate },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'organization')} label={r.status} /> },
  ];

  const balanceColumns: TableColumn<OrganizerBalanceRecord>[] = [
    { key: 'org', header: 'Organization', render: (r) => <strong>{r.organizationName}</strong> },
    { key: 'gmv', header: 'GMV', align: 'right', render: (r) => (canSeeMoney && r.gmv !== null ? formatCurrency(r.gmv, r.currency) : '—') },
    { key: 'gp', header: 'Gross Payable', align: 'right', render: (r) => (canSeeMoney && r.grossPayable !== null ? formatCurrency(r.grossPayable, r.currency) : '—') },
    { key: 'ded', header: 'Deductions / Refunds', align: 'right', render: (r) => (canSeeMoney && r.deductions !== null ? formatCurrency(r.deductions, r.currency) : '—') },
    { key: 'np', header: 'Net Payable', align: 'right', render: (r) => (canSeeMoney && r.netPayable !== null ? formatCurrency(r.netPayable, r.currency) : '—') },
    { key: 'paid', header: 'Paid', align: 'right', render: (r) => (canSeeMoney && r.amountPaid !== null ? formatCurrency(r.amountPaid, r.currency) : '—') },
    { key: 'out', header: 'Outstanding', align: 'right', render: (r) => (canSeeMoney && r.outstanding !== null ? formatCurrency(r.outstanding, r.currency) : '—') },
    { key: 'dt', header: 'Last Settlement', render: (r) => r.lastSettlementDate ?? '—' },
  ];

  const refundColumns: TableColumn<RefundRecord>[] = [
    { key: 'ref', header: 'Refund Ref', render: (r) => <span className="mono">{r.refundRef}</span> },
    { key: 'bref', header: 'Booking', render: (r) => <span className="mono">{r.bookingRef}</span> },
    { key: 'cust', header: 'Customer', render: (r) => r.customerMasked },
    { key: 'org', header: 'Org / Event', render: (r) => `${r.organizerName} · ${r.eventTitle}` },
    { key: 'mod', header: 'Model', render: (r) => <StatusBadge tone={r.collectionModel === 'platform' ? 'info' : 'neutral'} label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'} /> },
    { key: 'req', header: 'Requested / Completed', align: 'right', render: (r) => (canSeeMoney ? `${formatCurrency(r.requestedAmount, r.currency)} / ${r.completedAmount !== null ? formatCurrency(r.completedAmount, r.currency) : '—'}` : '••••') },
    { key: 'reason', header: 'Reason', render: (r) => r.reason },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'refund')} label={r.status} /> },
  ];

  const payoutColumns: TableColumn<PayoutRecord>[] = [
    { key: 'ref', header: 'Payout Ref', render: (r) => <span className="mono">{r.payoutRef}</span> },
    { key: 'org', header: 'Organization', render: (r) => <strong>{r.organizationName}</strong> },
    { key: 'amt', header: 'Amount', align: 'right', render: (r) => (canSeeMoney ? formatCurrency(r.amount, r.currency) : '••••') },
    { key: 'dst', header: 'Destination (Masked)', render: (r) => <span className="mono">{r.destinationMasked}</span> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'payout')} label={r.status} /> },
    { key: 'ini', header: 'Initiated / Completed', render: (r) => `${r.initiatedDate} → ${r.completedDate ?? '—'}` },
    { key: 'pref', header: 'Provider Ref', render: (r) => <span className="mono">{r.providerRefMasked ?? '—'}</span> },
  ];

  const settlementColumns: TableColumn<SettlementRecord>[] = [
    { key: 'ref', header: 'Settlement Ref', render: (r) => <span className="mono">{r.settlementRef}</span> },
    { key: 'op', header: 'Organization / Provider', render: (r) => r.organizationOrProvider },
    { key: 'per', header: 'Period', render: (r) => r.period },
    { key: 'exp', header: 'Expected / Actual', align: 'right', render: (r) => (canSeeMoney ? `${formatCurrency(r.expectedAmount, r.currency)} / ${formatCurrency(r.actualAmount, r.currency)}` : '••••') },
    { key: 'var', header: 'Variance', align: 'right', render: (r) => (canSeeMoney ? formatCurrency(r.variance, r.currency) : '••••') },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'settlement')} label={r.status} /> },
    { key: 'dt', header: 'Date', render: (r) => r.settlementDate },
  ];

  const reconColumns: TableColumn<ReconciliationRecord>[] = [
    { key: 'ref', header: 'Record Ref', render: (r) => <span className="mono">{r.recordRef}</span> },
    { key: 'type', header: 'Type', render: (r) => r.recordType },
    { key: 'diff', header: 'Expected / Actual / Diff', align: 'right', render: (r) => (canSeeMoney ? `${formatCurrency(r.expectedValue, r.currency)} / ${formatCurrency(r.actualValue, r.currency)} (${formatCurrency(r.difference, r.currency)})` : '••••') },
    { key: 'txn', header: 'Related TXN', render: (r) => <span className="mono">{r.relatedTransactionRef}</span> },
    { key: 'src', header: 'Source', render: (r) => r.source },
    { key: 'st', header: 'Reconciliation Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.reconciliationStatus, 'payment')} label={r.reconciliationStatus} /> },
    { key: 'dt', header: 'Date', render: (r) => r.date },
  ];

  function handleExportFinance() {
    if (!canExport) return;
    exportRowsToCsv(
      `ticketwale-finance-${activeTab}.csv`,
      ['Metric / Item', 'Value'],
      overviewKpis.map((k) => [k.label, k.value ?? '—'])
    );
    pushToast({ tone: 'success', title: 'Financial data exported', description: `Section: ${activeTab} · Currency: ${currency}` });
  }

  function submitOverride(e: React.FormEvent) {
    e.preventDefault();
    if (!overrideForm.organizationName.trim() || !overrideForm.effectiveFrom) {
      setOverrideErr('Organization name and effective date are required.');
      return;
    }
    setOverrideErr('');
    setConfirmAction({
      title: 'Confirm Collection Model Override',
      desc: 'Collection configuration changes apply forward from the effective date and create a new rule version without altering historical transactions.',
      run: async () => {
        const outcome = await mutateApiResource(
          '/api/super-admin/finance/collection-models',
          'POST',
          overrideForm,
          'Saving collection model overrides requires a connected financial configuration service.'
        );
        pushToast({
          tone: outcome.status === 'ready' ? 'success' : 'warning',
          title: outcome.status === 'ready' ? 'Collection override saved' : 'Configuration not submitted',
          description: outcome.status === 'ready' ? `${overrideForm.organizationName}` : outcome.status === 'unavailable' ? outcome.reason : outcome.message,
        });
        setOverrideOpen(false);
      },
    });
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Finance' }, { label: 'Financial Management' }]}
        title="Financial Management"
        subtitle="Hybrid collection governance separating GMV, platform cash, organizer value, commissions, balances, refunds, payouts, and reconciliation."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        primaryAction={
          canExport ? (
            <Button variant="primary" onClick={handleExportFinance}>
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export Financial View</span>
            </Button>
          ) : undefined
        }
      />

      <SubNavTabs tabs={tabs} activeTab={activeTab} onChange={switchTab} ariaLabel="Financial Management sections" />

      <ModuleFilterBar
        fields={FILTER_FIELDS}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilterVals({})}
      />

      {activeTab === 'overview' && (
        <>
          <SummaryKpiGrid metrics={overviewKpis} />
          <div className="grid-split-8-4">
            <ChartCard
              title="GMV, Platform Cash & Organizer Value Trend"
              summary="Financial series remain separated across collection models and never fabricate uncollected revenue."
              status={!canSeeMoney ? 'unavailable' : res.status === 'error' ? 'error' : overviewSeries.length > 0 ? 'ready' : 'empty'}
              unavailableReason={!canSeeMoney ? 'Restricted to Finance and Executive roles.' : res.unavailableReason}
              emptyReason="No financial time-series points exist for the selected period."
              errorMessage={res.errorMessage}
              onRetry={() => void res.reload()}
              chartView={<MultiLineFinancialChart points={overviewSeries} currency={currency} />}
              tableView={
                <table className="tw-table">
                  <thead>
                    <tr><th>Period</th><th className="num">GMV</th><th className="num">Model A Cash</th><th className="num">Model B Value</th><th className="num">Platform Revenue</th></tr>
                  </thead>
                  <tbody>
                    {overviewSeries.map((p) => (
                      <tr key={p.label}>
                        <td>{p.label}</td>
                        <td className="num">{formatCurrency(p.gmv, currency)}</td>
                        <td className="num">{formatCurrency(p.platformCollectedCash, currency)}</td>
                        <td className="num">{formatCurrency(p.organizerCollectedValue, currency)}</td>
                        <td className="num">{p.platformRevenue !== null ? formatCurrency(p.platformRevenue, currency) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />

            <article className="tw-card" aria-label="Collection Model Comparison">
              <div className="kpi-card-top">
                <h2 className="type-headline">Collection Model Comparison</h2>
                <button
                  type="button"
                  className="tw-link"
                  style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', fontSize: 'var(--type-footnote-size)' }}
                  onClick={() => switchTab('collection-models')}
                >
                  Configure
                </button>
              </div>
              {!canSeeMoney ? (
                <div className="tw-recessed type-footnote">Restricted to Finance and Executive roles.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  <div className="mini-stat">
                    <span className="type-footnote">
                      Platform Collection (Model A
                      {res.data?.overview?.platformCollectionCount !== undefined && res.data?.overview?.platformCollectionCount !== null
                        ? ` · ${formatNumber(res.data.overview.platformCollectionCount)} events`
                        : ''}
                      )
                    </span>
                    <strong className="type-title tabular">
                      {(res.data?.overview?.platformCollectedCash ?? derivedFinance?.platformCollectedCash) !== null &&
                      (res.data?.overview?.platformCollectedCash ?? derivedFinance?.platformCollectedCash) !== undefined
                        ? formatCurrency(
                            Number(res.data?.overview?.platformCollectedCash ?? derivedFinance?.platformCollectedCash),
                            currency
                          )
                        : '—'}
                    </strong>
                  </div>
                  <div className="mini-stat">
                    <span className="type-footnote">
                      Organizer Collection (Model B
                      {res.data?.overview?.organizerCollectionCount !== undefined && res.data?.overview?.organizerCollectionCount !== null
                        ? ` · ${formatNumber(res.data.overview.organizerCollectionCount)} events`
                        : ''}
                      )
                    </span>
                    <strong className="type-title tabular">
                      {(res.data?.overview?.organizerCollectedValue ?? derivedFinance?.organizerCollectedValue) !== null &&
                      (res.data?.overview?.organizerCollectedValue ?? derivedFinance?.organizerCollectedValue) !== undefined
                        ? formatCurrency(
                            Number(res.data?.overview?.organizerCollectedValue ?? derivedFinance?.organizerCollectedValue),
                            currency
                          )
                        : '—'}
                    </strong>
                  </div>
                  <span className="type-footnote">
                    Event-level model overrides active:{' '}
                    <strong>
                      {res.data?.overview?.eventOverrideCount ??
                        (res.data?.collectionModels ?? []).filter((m) => m.inheritance === 'Event Override').length}
                    </strong>
                  </span>
                </div>
              )}
            </article>
          </div>

          <section className="tw-card" aria-label="Financial and Settlement Breakdown">
            <div className="kpi-card-top">
              <h2 className="type-headline">Financial &amp; Settlement Breakdown</h2>
              <span className="type-footnote">Gateway charges, taxes, discounts &amp; settlement health</span>
            </div>
            <div className="metric-strip-grid">
              <div className="mini-stat">
                <span className="type-footnote">Outstanding Settlement</span>
                <strong className="tabular">
                  {!canSeeMoney
                    ? '••••'
                    : res.data?.overview?.outstandingSettlement !== undefined && res.data?.overview?.outstandingSettlement !== null
                      ? formatCurrency(res.data.overview.outstandingSettlement, currency)
                      : '—'}
                </strong>
              </div>
              <div className="mini-stat">
                <span className="type-footnote">Average Order Value</span>
                <strong className="tabular">
                  {!canSeeMoney
                    ? '••••'
                    : res.data?.overview?.averageOrderValue !== undefined && res.data?.overview?.averageOrderValue !== null
                      ? formatCurrency(res.data.overview.averageOrderValue, currency)
                      : '—'}
                </strong>
              </div>
              <div className="mini-stat">
                <span className="type-footnote">Payment Success Rate</span>
                <strong className="tabular">
                  {res.data?.overview?.paymentSuccessRatePct !== undefined && res.data?.overview?.paymentSuccessRatePct !== null
                    ? `${res.data.overview.paymentSuccessRatePct}%`
                    : '—'}
                </strong>
              </div>
              <div className="mini-stat">
                <span className="type-footnote">Discounts Applied</span>
                <strong className="tabular">
                  {!canSeeMoney
                    ? '••••'
                    : res.data?.overview?.discounts !== undefined && res.data?.overview?.discounts !== null
                      ? formatCurrency(res.data.overview.discounts, currency)
                      : '—'}
                </strong>
              </div>
              <div className="mini-stat">
                <span className="type-footnote">Gateway Charges</span>
                <strong className="tabular">
                  {!canSeeMoney
                    ? '••••'
                    : res.data?.overview?.gatewayCharges !== undefined && res.data?.overview?.gatewayCharges !== null
                      ? formatCurrency(res.data.overview.gatewayCharges, currency)
                      : '—'}
                </strong>
              </div>
              <div className="mini-stat">
                <span className="type-footnote">Taxes Collected</span>
                <strong className="tabular">
                  {!canSeeMoney
                    ? '••••'
                    : res.data?.overview?.taxesCollected !== undefined && res.data?.overview?.taxesCollected !== null
                      ? formatCurrency(res.data.overview.taxesCollected, currency)
                      : '—'}
                </strong>
              </div>
            </div>
          </section>
        </>
      )}

      {activeTab === 'transactions' && (
        <section className="tw-card">
          <DataTable
            viewId="finance.transactions"
            cardColumns={2}
            columns={txnColumns}
            rows={res.data?.transactions ?? []}
            rowKey={(r) => r.txnRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            errorMessage={res.errorMessage}
            onRetry={() => void res.reload()}
            emptyTitle="No transactions available"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search TXN ref, booking ref, provider ref, organizer, or event..."
            enableColumnChooser
            enablePagination
            renderCard={(r) => {
              const openDetail = () =>
                setSelectedDetail({
                  title: `Transaction ${r.txnRef}`,
                  fields: [
                    ['Booking Reference', r.bookingRef],
                    ['Collection Model', r.collectionModel === 'platform' ? 'Platform Collection (Model A)' : 'Organizer Collection (Model B)'],
                    ['Provider Ref (Masked)', r.providerRefMasked],
                    ['Gross / Net', canSeeMoney ? `${formatCurrency(r.grossAmount, r.currency)} / ${r.netAmount !== null ? formatCurrency(r.netAmount, r.currency) : '—'}` : '••••'],
                    ['Reconciliation Status', r.reconciliationStatus ?? 'Unreconciled'],
                  ],
                });
              return (
                <RecordCard
                  title={r.organizerName}
                  subtitle={`${r.eventTitle} · ${r.txnRef}`}
                  badges={
                    <>
                      <StatusBadge
                        tone={r.collectionModel === 'platform' ? 'info' : 'neutral'}
                        label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
                      />
                      <StatusBadge tone={resolveStatusTone(r.status, 'payment')} label={r.status} />
                    </>
                  }
                  fields={[
                    { label: 'TXN Ref', value: r.txnRef, mono: true },
                    { label: 'Booking Ref', value: r.bookingRef, mono: true },
                    { label: 'Customer', value: r.customerMasked },
                    { label: 'Provider', value: `${r.provider} (${r.providerRefMasked})` },
                    {
                      label: 'Gross Amount',
                      value: canSeeMoney ? formatCurrency(r.grossAmount, r.currency) : '••••',
                      tabular: true,
                    },
                    {
                      label: 'Fees / Tax',
                      value: canSeeMoney && r.fees !== null ? formatCurrency(r.fees, r.currency) : '—',
                      tabular: true,
                    },
                    {
                      label: 'Net Amount',
                      value: canSeeMoney && r.netAmount !== null ? formatCurrency(r.netAmount, r.currency) : '—',
                      tabular: true,
                    },
                    { label: 'Reconciliation', value: r.reconciliationStatus ?? 'Unreconciled' },
                  ]}
                  footerMeta={`Date: ${r.date}`}
                  actions={
                    <Button size="sm" variant="secondary" onClick={openDetail}>
                      Inspect
                    </Button>
                  }
                />
              );
            }}
            onRowClick={(r) =>
              setSelectedDetail({
                title: `Transaction ${r.txnRef}`,
                fields: [
                  ['Booking Reference', r.bookingRef],
                  ['Collection Model', r.collectionModel === 'platform' ? 'Platform Collection (Model A)' : 'Organizer Collection (Model B)'],
                  ['Provider Ref (Masked)', r.providerRefMasked],
                  ['Gross / Net', canSeeMoney ? `${formatCurrency(r.grossAmount, r.currency)} / ${r.netAmount !== null ? formatCurrency(r.netAmount, r.currency) : '—'}` : '••••'],
                  ['Reconciliation Status', r.reconciliationStatus ?? 'Unreconciled'],
                ],
              })
            }
          />
        </section>
      )}

      {activeTab === 'collection-models' && (
        <section className="tw-card">
          <DataTable
            viewId="finance.collection-models"
            cardColumns={2}
            columns={modelColumns}
            rows={res.data?.collectionModels ?? []}
            rowKey={(r) => r.configId}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No collection model overrides"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search organization, event, or provider..."
            enablePagination
            renderCard={(r) => (
              <RecordCard
                title={r.organizationName}
                subtitle={r.eventOverrideTitle ?? 'All Events (Org Default)'}
                badges={
                  <>
                    <StatusBadge
                      tone={r.effectiveModel === 'platform' ? 'info' : 'neutral'}
                      label={r.effectiveModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
                    />
                    <StatusBadge tone={resolveStatusTone(r.status, 'organization')} label={r.status} />
                  </>
                }
                fields={[
                  { label: 'Source', value: r.inheritance },
                  { label: 'Provider', value: r.provider },
                  { label: 'Effective Period', value: `${r.effectiveFrom} → ${r.effectiveUntil ?? 'Ongoing'}` },
                  { label: 'Updated By', value: `${r.updatedBy} (${r.lastUpdated})` },
                ]}
              />
            )}
            toolbarExtra={
              canManage ? (
                <Button size="sm" variant="secondary" onClick={() => setOverrideOpen(true)}>
                  <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Add Event Override</span>
                </Button>
              ) : undefined
            }
          />
        </section>
      )}

      {activeTab === 'commissions' && (
        <section className="tw-card">
          <DataTable
            viewId="finance.commissions"
            cardColumns={2}
            columns={commissionColumns}
            rows={res.data?.commissionRules ?? []}
            rowKey={(r) => r.ruleRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No commission or fee rules configured"
            emptyDescription="Commission and service fee rules appear here once approved in platform financial configuration."
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search rule name, reference, or scope..."
            enablePagination
            renderCard={(r) => (
              <RecordCard
                title={r.ruleName}
                subtitle={r.scope}
                badges={<StatusBadge tone={resolveStatusTone(r.status, 'organization')} label={r.status} />}
                fields={[
                  { label: 'Rule Ref', value: r.ruleRef, mono: true },
                  { label: 'Type', value: r.commissionType },
                  { label: 'Rate / Value', value: r.rateDisplay, tabular: true },
                  { label: 'Service Fee', value: r.feeType },
                  { label: 'Effective Date', value: r.effectiveDate },
                ]}
              />
            )}
          />
        </section>
      )}

      {activeTab === 'balances' && (
        <section className="tw-card">
          <DataTable
            viewId="finance.balances"
            cardColumns={2}
            columns={balanceColumns}
            rows={res.data?.balances ?? []}
            rowKey={(r) => r.balanceRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No organizer balances found"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search organization or balance ref..."
            enablePagination
            density="comfortable"
            renderCard={(r) => (
              <RecordCard
                title={r.organizationName}
                subtitle={r.balanceRef}
                fields={[
                  { label: 'GMV', value: canSeeMoney && r.gmv !== null ? formatCurrency(r.gmv, r.currency) : '—', tabular: true },
                  { label: 'Gross Payable', value: canSeeMoney && r.grossPayable !== null ? formatCurrency(r.grossPayable, r.currency) : '—', tabular: true },
                  { label: 'Deductions / Refunds', value: canSeeMoney && r.deductions !== null ? formatCurrency(r.deductions, r.currency) : '—', tabular: true },
                  { label: 'Net Payable', value: canSeeMoney && r.netPayable !== null ? formatCurrency(r.netPayable, r.currency) : '—', tabular: true },
                  { label: 'Paid', value: canSeeMoney && r.amountPaid !== null ? formatCurrency(r.amountPaid, r.currency) : '—', tabular: true },
                  { label: 'Outstanding', value: canSeeMoney && r.outstanding !== null ? formatCurrency(r.outstanding, r.currency) : '—', tabular: true },
                  { label: 'Last Settlement', value: r.lastSettlementDate ?? '—' },
                ]}
              />
            )}
          />
        </section>
      )}

      {activeTab === 'refunds' && (
        <section className="tw-card">
          <DataTable
            viewId="finance.refunds"
            cardColumns={2}
            columns={refundColumns}
            rows={res.data?.refunds ?? []}
            rowKey={(r) => r.refundRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No refund records"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search refund ref, booking, customer, or event..."
            enablePagination
            renderCard={(r) => (
              <RecordCard
                title={`${r.organizerName} · ${r.eventTitle}`}
                subtitle={`${r.refundRef} · Booking ${r.bookingRef}`}
                badges={
                  <>
                    <StatusBadge
                      tone={r.collectionModel === 'platform' ? 'info' : 'neutral'}
                      label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
                    />
                    <StatusBadge tone={resolveStatusTone(r.status, 'refund')} label={r.status} />
                  </>
                }
                fields={[
                  { label: 'Refund Ref', value: r.refundRef, mono: true },
                  { label: 'Booking Ref', value: r.bookingRef, mono: true },
                  { label: 'Customer', value: r.customerMasked },
                  {
                    label: 'Requested / Completed',
                    value: canSeeMoney
                      ? `${formatCurrency(r.requestedAmount, r.currency)} / ${r.completedAmount !== null ? formatCurrency(r.completedAmount, r.currency) : '—'}`
                      : '••••',
                    tabular: true,
                  },
                  { label: 'Reason', value: r.reason, fullWidth: true },
                ]}
              />
            )}
          />
        </section>
      )}

      {activeTab === 'payouts' && (
        <section className="tw-card">
          <DataTable
            viewId="finance.payouts"
            cardColumns={2}
            columns={payoutColumns}
            rows={res.data?.payouts ?? []}
            rowKey={(r) => r.payoutRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No payout records"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search payout ref, organization, or provider ref..."
            enablePagination
            renderCard={(r) => (
              <RecordCard
                title={r.organizationName}
                subtitle={r.payoutRef}
                badges={<StatusBadge tone={resolveStatusTone(r.status, 'payout')} label={r.status} />}
                fields={[
                  { label: 'Payout Ref', value: r.payoutRef, mono: true },
                  { label: 'Amount', value: canSeeMoney ? formatCurrency(r.amount, r.currency) : '••••', tabular: true },
                  { label: 'Destination (Masked)', value: r.destinationMasked, mono: true },
                  { label: 'Provider Ref', value: r.providerRefMasked ?? '—', mono: true },
                  { label: 'Initiated / Completed', value: `${r.initiatedDate} → ${r.completedDate ?? '—'}`, fullWidth: true },
                ]}
              />
            )}
          />
        </section>
      )}

      {activeTab === 'settlements' && (
        <section className="tw-card">
          <DataTable
            viewId="finance.settlements"
            cardColumns={2}
            columns={settlementColumns}
            rows={res.data?.settlements ?? []}
            rowKey={(r) => r.settlementRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No settlement records"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search settlement ref or organization..."
            enablePagination
            density="comfortable"
            renderCard={(r) => (
              <RecordCard
                title={r.organizationOrProvider}
                subtitle={`${r.settlementRef} · ${r.period}`}
                badges={<StatusBadge tone={resolveStatusTone(r.status, 'settlement')} label={r.status} />}
                fields={[
                  { label: 'Settlement Ref', value: r.settlementRef, mono: true },
                  { label: 'Period', value: r.period },
                  {
                    label: 'Expected / Actual',
                    value: canSeeMoney ? `${formatCurrency(r.expectedAmount, r.currency)} / ${formatCurrency(r.actualAmount, r.currency)}` : '••••',
                    tabular: true,
                  },
                  { label: 'Variance', value: canSeeMoney ? formatCurrency(r.variance, r.currency) : '••••', tabular: true },
                  { label: 'Date', value: r.settlementDate },
                ]}
              />
            )}
          />
        </section>
      )}

      {activeTab === 'reconciliation' && (
        <section className="tw-card">
          <DataTable
            viewId="finance.reconciliation"
            cardColumns={2}
            columns={reconColumns}
            rows={res.data?.reconciliation ?? []}
            rowKey={(r) => r.recordRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No reconciliation exceptions or entries"
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search record ref or transaction..."
            enablePagination
            renderCard={(r) => (
              <RecordCard
                title={r.recordType}
                subtitle={`${r.recordRef} · ${r.source}`}
                badges={<StatusBadge tone={resolveStatusTone(r.reconciliationStatus, 'payment')} label={r.reconciliationStatus} />}
                fields={[
                  { label: 'Record Ref', value: r.recordRef, mono: true },
                  { label: 'Related TXN', value: r.relatedTransactionRef, mono: true },
                  { label: 'Source', value: r.source },
                  {
                    label: 'Expected / Actual / Diff',
                    value: canSeeMoney
                      ? `${formatCurrency(r.expectedValue, r.currency)} / ${formatCurrency(r.actualValue, r.currency)} (${formatCurrency(r.difference, r.currency)})`
                      : '••••',
                    tabular: true,
                    fullWidth: true,
                  },
                ]}
                footerMeta={`Date: ${r.date}`}
                actions={
                  canReconcile ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setConfirmAction({
                          title: `Mark ${r.recordRef} Reviewed`,
                          desc: 'Mark this variance entry as manually reviewed. Unmatched entries are never marked settled automatically.',
                          run: async () => {
                            await mutateApiResource(`/api/super-admin/finance/reconciliation/${r.recordRef}/review`, 'POST', { reviewed: true });
                            pushToast({ tone: 'info', title: 'Review action recorded', description: r.recordRef });
                          },
                        })
                      }
                    >
                      Mark Reviewed
                    </Button>
                  ) : undefined
                }
              />
            )}
            onRowClick={(r) => {
              if (!canReconcile) return;
              setConfirmAction({
                title: `Mark ${r.recordRef} Reviewed`,
                desc: 'Mark this variance entry as manually reviewed. Unmatched entries are never marked settled automatically.',
                run: async () => {
                  await mutateApiResource(`/api/super-admin/finance/reconciliation/${r.recordRef}/review`, 'POST', { reviewed: true });
                  pushToast({ tone: 'info', title: 'Review action recorded', description: r.recordRef });
                },
              });
            }}
          />
        </section>
      )}

      {activeTab === 'settings' && (
        <section className="tw-card">
          <div className="kpi-card-top">
            <h2 className="type-headline">Approved Financial Settings &amp; Versioned Defaults</h2>
            <span className="type-footnote" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <ShieldCheck size={14} strokeWidth={1.5} aria-hidden="true" />
              Immutable effective-dated changes
            </span>
          </div>
          <div className="metric-strip-grid">
            <div className="mini-stat"><span className="type-footnote">Platform Default Model</span><strong>{res.data?.settings?.defaultCollectionModel ?? '—'}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Settlement Policy</span><strong>{res.data?.settings?.settlementCycle ?? '—'}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Commission / Tax Defaults</span><strong>Not configured</strong></div>
            <div className="mini-stat"><span className="type-footnote">Last Updated By</span><strong>{res.data?.settings?.lastUpdatedBy ?? '—'}</strong></div>
          </div>
        </section>
      )}

      <DetailDrawer open={Boolean(selectedDetail)} title={selectedDetail?.title ?? 'Details'} onClose={() => setSelectedDetail(null)}>
        {selectedDetail?.fields.map(([k, v]) => (
          <div key={k} className="mini-stat"><span className="type-footnote">{k}</span><strong>{v}</strong></div>
        ))}
      </DetailDrawer>

      <DetailDrawer open={overrideOpen} title="Add Event Collection Override" onClose={() => setOverrideOpen(false)}>
        <form onSubmit={submitOverride} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <FormField id="ov-org" label="Organization Name" required>
            <TextField
              id="ov-org"
              required
              value={overrideForm.organizationName}
              onChange={(organizationName) => setOverrideForm({ ...overrideForm, organizationName })}
            />
          </FormField>
          <FormField id="ov-evt" label="Event Title (leave blank for org default)">
            <TextField
              id="ov-evt"
              value={overrideForm.eventTitle}
              onChange={(eventTitle) => setOverrideForm({ ...overrideForm, eventTitle })}
            />
          </FormField>
          <FormField id="ov-mod" label="Collection Model">
            <RadioGroup<'platform' | 'organizer'>
              id="ov-mod"
              value={overrideForm.model}
              onChange={(model) => setOverrideForm({ ...overrideForm, model })}
              options={[
                { value: 'platform', label: 'Platform Collection (Model A)', description: 'Ticketwale collects payment cleanly into escrow' },
                { value: 'organizer', label: 'Organizer Collection (Model B)', description: 'Organizer gateway settles direct funds' },
              ]}
            />
          </FormField>
          <FormField id="ov-eff" label="Effective From Date" required error={overrideErr || undefined}>
            <DatePicker
              id="ov-eff"
              value={overrideForm.effectiveFrom}
              error={Boolean(overrideErr)}
              onChange={(effectiveFrom) => setOverrideForm({ ...overrideForm, effectiveFrom })}
            />
          </FormField>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
            <Button variant="tertiary" onClick={() => setOverrideOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Version</Button>
          </div>
        </form>
      </DetailDrawer>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? 'Confirm'}
        description={confirmAction?.desc ?? ''}
        onConfirm={() => {
          const fn = confirmAction?.run;
          setConfirmAction(null);
          if (fn) void fn();
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
