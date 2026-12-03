/**
 * Mirrors the ASP.NET Core DTOs in
 * backend/JobTrackr.Application/DTOs — keep this file in sync when the API changes.
 * The API serialises enums as strings (JsonStringEnumConverter), so these unions
 * are exactly what travels over the wire.
 */

export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
] as const

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export const WORK_MODES = ['Onsite', 'Hybrid', 'Remote'] as const

export type WorkMode = (typeof WORK_MODES)[number]

export const ROLES = { admin: 'Admin', user: 'User' } as const

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  expiresAt: string
  email: string
  fullName: string
  roles: string[]
}

export interface CurrentUser {
  id: string
  email: string
  name: string | null
  roles: string[]
}

export interface PagedResult<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface ApplicationListItem {
  id: number
  companyId: number
  companyName: string
  title: string
  location: string | null
  workMode: WorkMode
  status: ApplicationStatus
  appliedOn: string | null
  createdAt: string
}

export interface StatusHistoryEntry {
  fromStatus: ApplicationStatus | null
  toStatus: ApplicationStatus
  changedAt: string
}

export interface ApplicationDetail {
  id: number
  companyId: number
  companyName: string
  title: string
  jobUrl: string | null
  location: string | null
  workMode: WorkMode
  salaryMin: number | null
  salaryMax: number | null
  source: string | null
  jobDescription: string | null
  status: ApplicationStatus
  appliedOn: string | null
  notes: string | null
  resumeId: number | null
  createdAt: string
  updatedAt: string | null
  history: StatusHistoryEntry[]
}

export interface ApplicationQuery {
  status?: ApplicationStatus
  search?: string
  page: number
  pageSize: number
}

export interface ApplicationPayload {
  companyName: string
  title: string
  jobUrl?: string | null
  location?: string | null
  workMode: WorkMode
  salaryMin?: number | null
  salaryMax?: number | null
  source?: string | null
  jobDescription?: string | null
  appliedOn?: string | null
  notes?: string | null
  resumeId?: number | null
  status?: ApplicationStatus
}

export interface AdminUser {
  id: string
  email: string
  fullName: string
  createdAt: string
}

/** Shape of ASP.NET Core ProblemDetails / controller error bodies. */
export interface ApiProblem {
  title?: string
  status?: number
  detail?: string
  errors?: string[] | Record<string, string[]>
}
export interface ApplicationSummary {
  total: number
  byStatus: Record<ApplicationStatus, number>
  recent: ApplicationListItem[]
}