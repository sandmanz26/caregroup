import { useEffect, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient, setupQueryIntegration } from '@/infrastructure/query/queryClient'

export function QueryProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    setupQueryIntegration()
  }, [])

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
