import { api } from '../lib/api'
import type {
  ApplicationDetail,
  ApplicationListItem,
  ApplicationPayload,
  ApplicationQuery,
  ApplicationStatus,
  PagedResult,
  ApplicationSummary 
} from '../types/api'

export async function fetchApplications(
  query: ApplicationQuery,
): Promise<PagedResult<ApplicationListItem>> {
  const { data } = await api.get<PagedResult<ApplicationListItem>>('/applications', {
    params: {
      status: query.status,
      search: query.search || undefined,
      page: query.page,
      pageSize: query.pageSize,
    },
  })
  return data
}

export async function fetchApplication(id: number): Promise<ApplicationDetail> {
  const { data } = await api.get<ApplicationDetail>(`/applications/${id}`)
  return data
}

export async function createApplication(
  payload: ApplicationPayload,
): Promise<ApplicationDetail> {
  const { data } = await api.post<ApplicationDetail>('/applications', payload)
  return data
}

export async function updateApplication(
  id: number,
  payload: ApplicationPayload,
): Promise<ApplicationDetail> {
  const { data } = await api.put<ApplicationDetail>(`/applications/${id}`, payload)
  return data
}

export async function changeApplicationStatus(
  id: number,
  status: ApplicationStatus,
): Promise<ApplicationDetail> {
  const { data } = await api.patch<ApplicationDetail>(`/applications/${id}/status`, { status })
  return data
}

export async function deleteApplication(id: number): Promise<void> {
  await api.delete(`/applications/${id}`)
}

/**
 * The API has no dedicated stats endpoint yet, so a status count is fetched as
 * a 1-row page and read from `totalCount`. Cheap, and it keeps the backend
 * untouched — swap it for `/api/applications/stats` when you add one.
 */
export async function countApplications(status?: ApplicationStatus): Promise<number> {
  const { data } = await api.get<PagedResult<ApplicationListItem>>('/applications', {
    params: { status, page: 1, pageSize: 1 },
  })
  return data.totalCount
}
export async function fetchSummary(): Promise<ApplicationSummary> {
  const { data } = await api.get<ApplicationSummary>('/applications/summary')
  return data
}