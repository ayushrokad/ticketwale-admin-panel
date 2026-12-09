import { PageHeader } from '../../../components/ui/PageHeader';
import { UnavailableState } from '../../../components/ui/StateViews';

export function OrganizerNotificationsPage({ embedded = false }: { embedded?: boolean } = {}) {
  return (
    <div className="tab-content-stack">
      {!embedded && (
        <PageHeader
          breadcrumbs={[{ label: 'Ticketwale Operations', to: '/organizer/profile' }, { label: 'Notifications' }]}
          title="Notifications"
          subtitle="Operational updates, gate alerts, and organization notifications."
        />
      )}

      <UnavailableState
        title="Notifications Feed Pending Backend Endpoint"
        reason="Notification listing and read-state synchronization endpoints are not yet configured in the Organizer backend API."
        badgeTone="warning"
        badgeLabel="Backend Pending"
      />
    </div>
  );
}
