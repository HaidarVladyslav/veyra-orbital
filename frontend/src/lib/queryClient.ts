import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../features/reserve/api/client'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retry network/server hiccups, but not 4xx responses (they won't succeed on retry).
      retry: (failureCount, error) =>
        failureCount < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})
