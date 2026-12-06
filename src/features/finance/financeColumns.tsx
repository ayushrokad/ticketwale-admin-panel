import type { TableColumn } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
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
import { formatCurrency } from '@/utils/formatters';
import { resolveStatusTone } from '@/utils/statusTone';

export function buildFinanceColumns(canSeeMoney: boolean) {
  const txnColumns: TableColumn<FinanceTransactionRecord>[] = [
    { key: 'ref', header: 'TXN Ref', sortValue: (r) => r.txnRef, render: (r) => <span className="mono">{r.txnRef}</span> },
    { key: 'bref', header: 'Booking Ref', render: (r) => <span className="mono">{r.bookingRef}</span> },
    { key: 'cust', header: 'Customer', render: (r) => r.customerMasked },
    {
      key: 'org',
      header: 'Organization / Event',
      render: (r) => (
        <div>
          <strong>{r.organizerName}</strong>
          <div className="type-footnote">{r.eventTitle}</div>
        </div>
      ),
    },
    {
      key: 'model',
      header: 'Model',
      render: (r) => (
        <StatusBadge
          tone={r.collectionModel === 'platform' ? 'info' : 'neutral'}
          label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
        />
      ),
    },
    { key: 'prov', header: 'Provider', render: (r) => r.provider },
    {
      key: 'gross',
      header: 'Gross Amount',
      align: 'right',
      sortValue: (r) => r.grossAmount,
      render: (r) => (canSeeMoney ? formatCurrency(r.grossAmount, r.currency) : '••••'),
    },
    {
      key: 'fees',
      header: 'Fees / Tax',
      align: 'right',
      defaultHidden: true,
      render: (r) => (canSeeMoney && r.fees !== null ? formatCurrency(r.fees, r.currency) : '—'),
    },
    {
      key: 'net',
      header: 'Net Amount',
      align: 'right',
      render: (r) => (canSeeMoney && r.netAmount !== null ? formatCurrency(r.netAmount, r.currency) : '—'),
    },
    {
      key: 'st',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'payment')} label={r.status} />,
    },
    { key: 'dt', header: 'Date', sortValue: (r) => r.date, render: (r) => r.date },
  ];

  const modelColumns: TableColumn<CollectionModelConfigRecord>[] = [
    { key: 'org', header: 'Organization', render: (r) => <strong>{r.organizationName}</strong> },
    { key: 'evt', header: 'Event Override', render: (r) => r.eventOverrideTitle ?? 'All Events (Org Default)' },
    {
      key: 'mod',
      header: 'Effective Model',
      render: (r) => (
        <StatusBadge
          tone={r.effectiveModel === 'platform' ? 'info' : 'neutral'}
          label={r.effectiveModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
        />
      ),
    },
    { key: 'inh', header: 'Source', render: (r) => r.inheritance },
    { key: 'prov', header: 'Provider', render: (r) => r.provider },
    { key: 'eff', header: 'Effective Period', render: (r) => `${r.effectiveFrom} → ${r.effectiveUntil ?? 'Ongoing'}` },
    {
      key: 'st',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'organization')} label={r.status} />,
    },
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
    {
      key: 'st',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'organization')} label={r.status} />,
    },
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
    {
      key: 'mod',
      header: 'Model',
      render: (r) => (
        <StatusBadge
          tone={r.collectionModel === 'platform' ? 'info' : 'neutral'}
          label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
        />
      ),
    },
    {
      key: 'req',
      header: 'Requested / Completed',
      align: 'right',
      render: (r) =>
        canSeeMoney
          ? `${formatCurrency(r.requestedAmount, r.currency)} / ${r.completedAmount !== null ? formatCurrency(r.completedAmount, r.currency) : '—'}`
          : '••••',
    },
    { key: 'reason', header: 'Reason', render: (r) => r.reason },
    {
      key: 'st',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'refund')} label={r.status} />,
    },
  ];

  const payoutColumns: TableColumn<PayoutRecord>[] = [
    { key: 'ref', header: 'Payout Ref', render: (r) => <span className="mono">{r.payoutRef}</span> },
    { key: 'org', header: 'Organization', render: (r) => <strong>{r.organizationName}</strong> },
    { key: 'amt', header: 'Amount', align: 'right', render: (r) => (canSeeMoney ? formatCurrency(r.amount, r.currency) : '••••') },
    { key: 'dst', header: 'Destination (Masked)', render: (r) => <span className="mono">{r.destinationMasked}</span> },
    {
      key: 'st',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'payout')} label={r.status} />,
    },
    { key: 'ini', header: 'Initiated / Completed', render: (r) => `${r.initiatedDate} → ${r.completedDate ?? '—'}` },
    { key: 'pref', header: 'Provider Ref', render: (r) => <span className="mono">{r.providerRefMasked ?? '—'}</span> },
  ];

  const settlementColumns: TableColumn<SettlementRecord>[] = [
    { key: 'ref', header: 'Settlement Ref', render: (r) => <span className="mono">{r.settlementRef}</span> },
    { key: 'op', header: 'Organization / Provider', render: (r) => r.organizationOrProvider },
    { key: 'per', header: 'Period', render: (r) => r.period },
    {
      key: 'exp',
      header: 'Expected / Actual',
      align: 'right',
      render: (r) => (canSeeMoney ? `${formatCurrency(r.expectedAmount, r.currency)} / ${formatCurrency(r.actualAmount, r.currency)}` : '••••'),
    },
    { key: 'var', header: 'Variance', align: 'right', render: (r) => (canSeeMoney ? formatCurrency(r.variance, r.currency) : '••••') },
    {
      key: 'st',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'settlement')} label={r.status} />,
    },
    { key: 'dt', header: 'Date', render: (r) => r.settlementDate },
  ];

  const reconColumns: TableColumn<ReconciliationRecord>[] = [
    { key: 'ref', header: 'Record Ref', render: (r) => <span className="mono">{r.recordRef}</span> },
    { key: 'type', header: 'Type', render: (r) => r.recordType },
    {
      key: 'diff',
      header: 'Expected / Actual / Diff',
      align: 'right',
      render: (r) =>
        canSeeMoney
          ? `${formatCurrency(r.expectedValue, r.currency)} / ${formatCurrency(r.actualValue, r.currency)} (${formatCurrency(r.difference, r.currency)})`
          : '••••',
    },
    { key: 'txn', header: 'Related TXN', render: (r) => <span className="mono">{r.relatedTransactionRef}</span> },
    { key: 'src', header: 'Source', render: (r) => r.source },
    {
      key: 'st',
      header: 'Reconciliation Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.reconciliationStatus, 'payment')} label={r.reconciliationStatus} />,
    },
    { key: 'dt', header: 'Date', render: (r) => r.date },
  ];

  return {
    txnColumns,
    modelColumns,
    commissionColumns,
    balanceColumns,
    refundColumns,
    payoutColumns,
    settlementColumns,
    reconColumns,
  };
}
