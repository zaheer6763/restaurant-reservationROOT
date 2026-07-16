import { QueryClient } from '@tanstack/react-query';

/**
 * Single shared React Query client instance.
 * Defaults are conservative: avoid refetching aggressively on window
 * focus for a reservation app (data doesn't change every second), but
 * do retry transient network failures.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 60 * 1000, // 1 minute
    },
    mutations: {
      retry: 0,
    },
  },
});
