'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState, useMemo } from 'react';
import { WatermelonProvider } from '@nozbe/watermelondb/DatabaseProvider';
import { database } from '@/models/database';
import { SyncProvider } from '@/stores/sync';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 5, // 5 minutes
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <WatermelonProvider database={database}>
        <SyncProvider>
          {children}
          <ReactQueryDevtools initialIsOpen={false} />
        </SyncProvider>
      </WatermelonProvider>
    </QueryClientProvider>
  );
}