import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { logoutRemote } from '../api/auth';
import { onSessionLost } from '../api/client';
import { clearTokens, getAccessToken, getRefreshToken } from './tokenStorage';

type Status = 'loading' | 'signedOut' | 'signedIn';

type SessionValue = {
  status: Status;
  signIn: () => void;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>{children}</SessionProvider>
    </QueryClientProvider>
  );
}

function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [access, refresh] = await Promise.all([getAccessToken(), getRefreshToken()]);
      if (cancelled) return;
      setStatus(access || refresh ? 'signedIn' : 'signedOut');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    onSessionLost(() => {
      queryClient.clear();
      setStatus('signedOut');
    });
  }, []);

  const value = useMemo<SessionValue>(
    () => ({
      status,
      signIn: () => setStatus('signedIn'),
      signOut: async () => {
        await logoutRemote();
        await clearTokens();
        queryClient.clear();
        setStatus('signedOut');
      },
    }),
    [status],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside AppProviders');
  return ctx;
}

export { queryClient };
