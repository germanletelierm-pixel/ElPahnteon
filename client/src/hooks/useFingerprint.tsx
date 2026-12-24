import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import FingerprintJS, { GetResult } from '@fingerprintjs/fingerprintjs';
import { LS_KEY_FINGERPRINT_LOG } from '../utils/constants';
import { setFingerprint } from '../utils/fingerprint';
import { useCsrf } from './useCsrf';
import { useServer } from './useServer';

type FingerprintContext = {
  loading: boolean;
  id: string | null;
  data: GetResult | null;
  error: unknown;
  eventId: string | null;
  refreshEventId: () => Promise<string>;
};

const FingerprintContext = createContext<FingerprintContext>({
  loading: true,
  id: null,
  data: null,
  error: null,
  eventId: null,
  refreshEventId: async () => {
    throw new Error('FingerprintContext.refreshEventId() not implemented');
  },
});

export const useFingerprint = (): FingerprintContext => useContext(FingerprintContext);

type FingerprintProviderProps = {
  children: React.ReactNode;
};

export const FingerprintProvider = ({ children }: FingerprintProviderProps) => {
  const [loading, setLoading] = useState(true);
  const [id, setId] = useState<string | null>(null);
  const [eventId, setEventId] = useState<string | null>(null);
  const [data, setData] = useState<GetResult | null>(null);
  const [error, setError] = useState<unknown>(null);
  const dataRef = useRef<GetResult | null>(null);
  const { csrfToken } = useCsrf();
  const Server = useServer();

  const refreshEventId = useCallback(async (): Promise<string> => {
    let result = dataRef.current;

    if (!result) {
      result = await (await FingerprintJS.load()).get();
      dataRef.current = result;
      setData(result);
    }

    const response = await Server.fpe(result);

    setId(response.visitorId);
    setEventId(response.eventId);
    setError(null);
    setFingerprint(response.visitorId);
    setLoading(false);

    return response.eventId;
  }, [Server]);

  useEffect(() => {
    let isMounted = true;

    if (!csrfToken) {
      return () => {
        isMounted = false;
      };
    }

    const process = async () => {
      const result = await (await FingerprintJS.load()).get();

      if (isMounted) {
        dataRef.current = result;
        setData(result);

        if (localStorage.getItem(LS_KEY_FINGERPRINT_LOG) === '1') {
          // eslint-disable-next-line no-console
          console.log(result);
        }

        Server.fpe(result)
          .then((d) => {
            setId(d.visitorId);
            setEventId(d.eventId);
            setFingerprint(d.visitorId);
            setLoading(false);
            // Dispatch a custom event when fingerprint is ready
            window.dispatchEvent(new Event('fingerprint-ready'));
          })
          .catch((err) => {
            console.error('Failed to send fingerprint to server:', err);
            setError(err);
            setLoading(false);
            window.dispatchEvent(new Event('fingerprint-ready'));
          });
      }
    };

    process().catch((err) => {
      if (isMounted) {
        setError(err);
        setLoading(false);
        window.dispatchEvent(new Event('fingerprint-ready'));
      }
    });

    return () => {
      isMounted = false;
    };
  }, [Server, csrfToken]);

  const contextValue = useMemo(() => ({
    loading,
    id,
    data,
    error,
    eventId,
    refreshEventId,
  }), [loading, id, data, error, eventId, refreshEventId]);

  return (
    <FingerprintContext.Provider value={contextValue}>
      {children}
    </FingerprintContext.Provider>
  );
};
