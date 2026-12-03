import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Briefcase, Pencil, Plus, Search, X } from 'lucide-react'
import { fetchApplications } from '../api/applicationsApi'
import { PageHeader } from '../components/PageHeader'
import { StatusBadge, WorkModeBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, EmptyState, ErrorState, SkeletonRows } from '../components/ui/Feedback'
import { Input } from '../components/ui/Field'
import { Pagination } from '../components/ui/Pagination'
import { getErrorMessage } from '../lib/api'
import { cn } from '../lib/cn'
import { formatDate } from '../lib/format'
import { queryKeys } from '../lib/queryKeys'
import { APPLICATION_STATUSES } from '../types/api'
import type { ApplicationStatus } from '../types/api'

const PAGE_SIZE = 10

export function ApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const rawStatus = searchParams.get('status')
  const status = (APPLICATION_STATUSES as readonly string[]).includes(rawStatus ?? '')
    ? (rawStatus as ApplicationStatus)
    : undefined
  const search = searchParams.get('search') ?? ''
  const page = Math.max(Number(searchParams.get('page') ?? '1') || 1, 1)

  const [searchText, setSearchText] = useState(search)

  // Keep the URL as the source of truth so filters survive refresh/back/share.
  const updateParams = (next: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(next)) {
      if (!value) params.delete(key)
      else params.set(key, value)
    }
    setSearchParams(params, { replace: true })
  }

  // Debounce typing so we do not fire a request per keystroke...
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchText.trim() !== search) {
        updateParams({ search: searchText.trim() || undefined, page: undefined })
      }
    }, 350)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText])

  // ...and adopt the URL when the user navigates back/forward.
  // This is state mirrored *from* the router, so an effect is the honest tool here.
  useEffect(() => {
    // eslint-disable-next-line react/set-state-in-effect
    setSearchText(search)
  }, [search])

  const query = useQuery({
    queryKey: queryKeys.applications({ status, search, page, pageSize: PAGE_SIZE }),
    queryFn: () => fetchApplications({ status, search, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })

  const items = query.data?.items ?? []
  const totalCount = query.data?.totalCount ?? 0
  const hasFilters = Boolean(status || search)

  return (
    <>
      <PageHeader
        title="Applications"
        subtitle={
          totalCount === 0
            ? 'Every role you are tracking lives here.'
            : `${totalCount} application${totalCount === 1 ? '' : 's'} tracked`
        }
        actions={
          <Link to="/applications/new">
            <Button icon={<Plus className="h-4 w-4" />}>New application</Button>
          </Link>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search company or role…"
              className="pl-9"
              aria-label="Search applications"
            />
            {searchText ? (
              <button
                type="button"
                onClick={() => setSearchText('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateParams({ status: undefined, page: undefined })}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-semibold transition',
                !status
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
              )}
            >
              All
            </button>
            {APPLICATION_STATUSES.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() =>
                  updateParams({
                    status: status === option ? undefined : option,
                    page: undefined,
                  })
                }
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition',
                  status === option
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {query.isError ? (
          <ErrorState
            message={getErrorMessage(query.error, 'Could not load applications.')}
            onRetry={() => void query.refetch()}
          />
        ) : query.isLoading ? (
          <SkeletonRows rows={6} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title={hasFilters ? 'No applications match those filters' : 'No applications yet'}
            description={
              hasFilters
                ? 'Try a different search term or clear the status filter.'
                : 'Add the first role you applied to and track it from wishlist to offer.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearchText('')
                    setSearchParams(new URLSearchParams(), { replace: true })
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Link to="/applications/new">
                  <Button icon={<Plus className="h-4 w-4" />}>Add application</Button>
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3">Role</th>
                    <th scope="col" className="px-5 py-3">Company</th>
                    <th scope="col" className="hidden px-5 py-3 md:table-cell">Location</th>
                    <th scope="col" className="px-5 py-3">Status</th>
                    <th scope="col" className="hidden px-5 py-3 sm:table-cell">Applied</th>
                    <th scope="col" className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((application) => (
                    <tr key={application.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/applications/${application.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {application.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-400 md:hidden">
                          {application.companyName}
                        </p>
                      </td>
                      <td className="hidden px-5 py-3.5 text-slate-600 md:table-cell">
                        {application.companyName}
                      </td>
                      <td className="hidden px-5 py-3.5 md:table-cell">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600">{application.location || '—'}</span>
                          <WorkModeBadge mode={application.workMode} />
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={application.status} />
                      </td>
                      <td className="hidden px-5 py-3.5 text-slate-500 sm:table-cell">
                        {formatDate(application.appliedOn ?? application.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/applications/${application.id}/edit`}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            title="Edit application"
                            aria-label={`Edit ${application.title}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/applications/${application.id}`}
                            className="rounded-lg px-2 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
                          >
                            Open
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={query.data?.page ?? page}
              totalPages={query.data?.totalPages ?? 1}
              totalCount={totalCount}
              pageSize={PAGE_SIZE}
              onPageChange={(next) => updateParams({ page: String(next) })}
            />
          </>
        )}
      </Card>
    </>
  )
}
