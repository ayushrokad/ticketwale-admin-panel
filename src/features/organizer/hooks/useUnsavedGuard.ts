import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function useUnsavedGuard(isDirty: boolean) {
  const navigate = useNavigate();
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!isDirty) return undefined;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const requestLeave = useCallback(
    (targetPath: string) => {
      if (!isDirty) {
        navigate(targetPath);
        return;
      }
      setPendingTarget(targetPath);
    },
    [isDirty, navigate]
  );

  const confirmLeave = useCallback(() => {
    const dest = pendingTarget;
    setPendingTarget(null);
    if (dest) {
      navigate(dest);
    }
  }, [pendingTarget, navigate]);

  const cancelLeave = useCallback(() => {
    setPendingTarget(null);
  }, []);

  return {
    confirmLeaveOpen: Boolean(pendingTarget),
    requestLeave,
    confirmLeave,
    cancelLeave,
  };
}
