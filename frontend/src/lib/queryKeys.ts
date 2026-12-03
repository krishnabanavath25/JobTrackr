import type { ApplicationQuery } from '../types/api'

/**
 * Central query-key factory. Everything that invalidates a cache entry imports
 * from here, so a typo can never leave a stale list on screen.
 */
export const queryKeys = {
  me: ['auth', 'me'] as const,
  dashboard: ['dashboard'] as const,
  applications: (query: ApplicationQuery) => ['applications', query] as const,
  applicationList: ['applications'] as const,
  application: (id: number) => ['application', id] as const,
  adminUsers: ['admin', 'users'] as const,
}
