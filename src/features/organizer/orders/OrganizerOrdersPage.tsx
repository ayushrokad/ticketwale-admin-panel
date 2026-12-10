import { useState } from 'react';
import { ModuleFilterBar, type ModuleFilterField } from '../../../components/ui/ModuleFilterBar';
import { PageHeader } from '../../../components/ui/PageHeader';
import { UnavailableState } from '../../../components/ui/StateViews';

const ORDER_FILTER_FIELDS: ModuleFilterField[] = [
  {
    key: 'paymentStatus',
    label: 'Payment status',
    type: 'select',
    options: [
      { value: 'paid', label: 'Paid' },
      { value: 'pending', label: 'Pending' },
      { value: 'failed', label: 'Failed' },
      { value: 'refunded', label: 'Refunded' },
      { value: 'cancelled', label: 'Cancelled' },
    ],
  },
];

export function OrganizerOrdersPage({ embedded = false }: { embedded?: boolean } = {}) {
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});

  return (
    <div className="tab-content-stack">
      {!embedded && (
        <PageHeader
          breadcrumbs={[{ label: 'Ticketwale Operations', to: '/organizer/tickets' }, { label: 'Orders' }]}
          title="Orders"
          subtitle="Track customer bookings, payment statuses, and refund settlement across organization events."
        />
      )}

      <ModuleFilterBar
        fields={ORDER_FILTER_FIELDS}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilterVals({})}
      />

      <UnavailableState
        title="Orders Feed Pending Backend Endpoint"
        reason="No verified organizer orders/transactions REST endpoint is configured in the API contract yet. Once deployed on the backend, live order history and payment filters will connect automatically."
        badgeTone="warning"
        badgeLabel="Backend Pending"
      />
    </div>
  );
}
