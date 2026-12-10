import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ErrorState, UnavailableState } from '../../../components/ui/StateViews';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';

export function OrganizerStatusAlert({
  status,
  title,
  message,
  isUnauthorized,
  unavailableTitle = 'Service Pending Backend Configuration',
  onRetry,
}: {
  status: 'unavailable' | 'error';
  title: string;
  message: string;
  isUnauthorized?: boolean;
  unavailableTitle?: string;
  onRetry?: () => void;
}) {
  const { logout } = useOrganizerAuth();
  const navigate = useNavigate();

  if (status === 'unavailable') {
    return (
      <UnavailableState
        title={unavailableTitle}
        reason={message}
        badgeTone="warning"
        badgeLabel="Backend Pending"
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
      <ErrorState
        title={isUnauthorized ? 'Session Authorization Required' : title}
        message={message}
        onRetry={onRetry}
      />
      {isUnauthorized && (
        <div>
          <Button
            variant="secondary"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
          >
            <LogOut size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>Sign in with Live Account</span>
          </Button>
        </div>
      )}
    </div>
  );
}
