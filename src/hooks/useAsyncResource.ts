import { useCallback, useEffect, useState } from 'react';
import { fetchApiResource, type RequestOptions, stampNow } from '../services/apiClient';

export interface AsyncResourceState<T> {
  loading: boolean;
  status: 'ready' | 'unavailable' | 'error';
  data: T | null;
  errorMessage?: string;
  unavailableReason?: string;
  lastUpdated: string;
  reload: () => Promise<void>;
}

export function useAsyncResource<T>(
  endpointPath: string,
  params: Record<string, string | number | boolean | undefined | null>,
  unavailableMessage: string,
  fallbackData: T,
  options?: RequestOptions
): AsyncResourceState<T> {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'ready' | 'unavailable' | 'error'>('unavailable');
  const [data, setData] = useState<T | null>(fallbackData);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [unavailableReason, setUnavailableReason] = useState<string | undefined>(unavailableMessage);
  const [lastUpdated, setLastUpdated] = useState<string>(() => stampNow());

  const paramsKey = JSON.stringify(params);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const outcome = await fetchApiResource<T>(
        endpointPath,
        JSON.parse(paramsKey) as Record<string, string | number | boolean | undefined | null>,
        unavailableMessage,
        options
      );
      setLastUpdated(outcome.lastUpdated);
      if (outcome.status === 'ready') {
        setStatus('ready');
        setData(outcome.data);
        setErrorMessage(undefined);
        setUnavailableReason(undefined);
      } else if (outcome.status === 'unavailable') {
        setStatus('unavailable');
        setData(fallbackData);
        setErrorMessage(undefined);
        setUnavailableReason(outcome.reason);
      } else {
        setStatus('error');
        setErrorMessage(outcome.message);
      }
    } finally {
      setLoading(false);
    }
  }, [endpointPath, paramsKey, unavailableMessage, options]);

  useEffect(() => {
    void load();
  }, [load]);

  return { loading, status, data, errorMessage, unavailableReason, lastUpdated, reload: load };
}
