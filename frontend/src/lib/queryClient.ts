import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      // Job data does not change under you; refetching on every tab focus is noise.
      refetchOnWindowFocus: false,
    },
  },
})
