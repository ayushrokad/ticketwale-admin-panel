import { AlertCircle, Clock, Info } from 'lucide-react';
import { MotionFeedback } from '@/components/motion';

export interface AuthFeedbackState {
  kind: 'error' | 'unavailable' | 'expired' | 'info';
  title?: string;
  message: string;
}

export function AuthenticationFeedback({ feedback }: { feedback: AuthFeedbackState | null }) {
  if (!feedback) return null;

  const isExpired = feedback.kind === 'expired';
  const isInfo = feedback.kind === 'info';
  const defaultTitle = isExpired
    ? 'Session expired'
    : isInfo
      ? 'Development mode active'
      : feedback.kind === 'unavailable'
        ? 'Authentication service unavailable'
        : 'Sign-in failed';

  const variantClass =
    feedback.kind === 'error'
      ? 'is-error'
      : isInfo
        ? 'is-info'
        : 'is-unavailable';

  return (
    <MotionFeedback>
      <div
        role={isExpired || isInfo ? 'status' : 'alert'}
        aria-live="polite"
        className={`auth-alert ${variantClass}`}
      >
        {isExpired ? (
          <Clock size={16} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        ) : isInfo ? (
          <Info size={16} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        ) : (
          <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
        )}
        <div>
          <div className="type-callout" style={{ fontWeight: 600 }}>
            {feedback.title ?? defaultTitle}
          </div>
          <div className="type-footnote" style={{ marginTop: 2 }}>
            {feedback.message}
          </div>
        </div>
      </div>
    </MotionFeedback>
  );
}
