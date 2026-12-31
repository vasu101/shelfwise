import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { refreshCatalog } from '@/lib/db/catalog'

const queryClient = new QueryClient()

/** Checks for a newer catalog. Suggestions always read the local copy. */
function CatalogRefresh() {
  useQuery({
    queryKey: ['catalog'],
    queryFn: refreshCatalog,
    staleTime: 60 * 60 * 1000,
  })
  return null
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <CatalogRefresh />
      {children}
    </QueryClientProvider>
  )
}
