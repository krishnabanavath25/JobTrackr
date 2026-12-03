import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  CircleDot,
  Plus,
  Search,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { countApplications, fetchApplications } from '../api/applicationsApi'
import { useAuth } from '../auth/authContext'
import { PageHeader } from '../components/PageHeader'
import { StatusBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, ErrorState, PageSpinner } from '../components/ui/Feedback'
import { getErrorMessage } from '../lib/api'
import { formatDate, timeAgo } from '../lib/format'
import { queryKeys } from '../lib/queryKeys'
import { APPLICATION_STATUSES } from '../types/api'
// import type { ApplicationStatus } from '../types/api'
import { fetchSummary } from '../api/applicationsApi'
import type { ApplicationListItem, ApplicationStatus } from '../types/api'


interface DashboardData {
  total: number
  counts: Record<ApplicationStatus, number>
  recent: ApplicationListItem[]
}

async function loadDashboard(): Promise<DashboardData> {
  const summary = await fetchSummary()
  return { total: summary.total, counts: summary.byStatus, recent: summary.recent }
}
// interface DashboardData {
//   total: number
//   counts: Record<ApplicationStatus, number>
//   recent: Awaited<ReturnType<typeof fetchApplications>>['items']
// }

// async function loadDashboard(): Promise<DashboardData> {
//   // No /stats endpoint yet: each status count is a 1-row page, read from totalCount.
//   const [total, wishlist, applied, interview, offer, rejected, recent] = await Promise.all([
//     countApplications(),
//     countApplications('Wishlist'),
//     countApplications('Applied'),
//     countApplications('Interview'),
//     countApplications('Offer'),
//     countApplications('Rejected'),
//     fetchApplications({ page: 1, pageSize: 5 }),
//   ])

//   return {
//     total,
//     counts: { Wishlist: wishlist, Applied: applied, Interview: interview, Offer: offer, Rejected: rejected },
//     recent: recent.items,
//   }
// }

function greeting(now: Date): string {
  const hour = now.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent,
}: {
  label: string
  value: number
  hint: string
  icon: LucideIcon
  accent: string
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">{hint}</p>
    </Card>
  )
}

const PIPELINE_COLORS: Record<ApplicationStatus, string> = {
  Wishlist: 'bg-slate-400',
  Applied: 'bg-sky-500',
  Interview: 'bg-amber-500',
  Offer: 'bg-emerald-500',
  Rejected: 'bg-rose-500',
}

export function DashboardPage() {
  const { userName } = useAuth()
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: loadDashboard,
  })

  // Read the clock once per mount; re-reading it during render would be impure.
  // eslint-disable-next-line react/purity
  const now = useMemo(() => new Date(), [])
  const firstName = userName.trim().split(/\s+/)[0] || 'there'

  return (
    <>
      <PageHeader
        title={`${greeting(now)}, ${firstName}`}
        subtitle={now.toLocaleDateString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}
        actions={
          <Link to="/applications/new">
            <Button icon={<Plus className="h-4 w-4" />}>New application</Button>
          </Link>
        }
      />

      {isLoading ? <PageSpinner label="Loading your pipeline…" /> : null}

      {isError ? (
        <Card>
          <ErrorState
            message={getErrorMessage(error, 'Could not load your dashboard.')}
            onRetry={() => void refetch()}
          />
        </Card>
      ) : null}

      {data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard
              label="Total"
              value={data.total}
              hint="Applications in your tracker"
              icon={Briefcase}
              accent="bg-indigo-50 text-indigo-600"
            />
            <StatCard
              label="In progress"
              value={data.counts.Applied + data.counts.Interview}
              hint="Applied or interviewing"
              icon={Send}
              accent="bg-sky-50 text-sky-600"
            />
            <StatCard
              label="Interviews"
              value={data.counts.Interview}
              hint="Currently in interview stage"
              icon={CalendarCheck}
              accent="bg-amber-50 text-amber-600"
            />
            <StatCard
              label="Offers"
              value={data.counts.Offer}
              hint="Congratulations are in order"
              icon={Sparkles}
              accent="bg-emerald-50 text-emerald-600"
            />
          </div>

          {data.total === 0 ? (
            <Card className="overflow-hidden">
              <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <TrendingUp className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Your pipeline is empty
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                    Add the first job you applied to and JobTrackr will keep the status,
                    history and follow-ups straight.
                  </p>
                </div>
                <Link to="/applications/new">
                  <Button icon={<Plus className="h-4 w-4" />}>Add your first application</Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-2">
                <div className="border-b border-slate-200 px-5 py-4">
                  <h2 className="text-sm font-semibold text-slate-900">Pipeline</h2>
                  <p className="text-xs text-slate-500">Where your applications stand right now</p>
                </div>
                <div className="space-y-4 px-5 py-5">
                  {APPLICATION_STATUSES.map((status) => {
                    const count = data.counts[status]
                    const percent = data.total === 0 ? 0 : Math.round((count / data.total) * 100)
                    return (
                      <div key={status}>
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <Link
                            to={`/applications?status=${status}`}
                            className="font-medium text-slate-700 hover:text-indigo-600"
                          >
                            {status}
                          </Link>
                          <span className="font-semibold text-slate-500">
                            {count}
                            <span className="ml-1 font-normal text-slate-400">({percent}%)</span>
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all ${PIPELINE_COLORS[status]}`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>

              <Card className="lg:col-span-3">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Recent applications</h2>
                    <p className="text-xs text-slate-500">Your five latest entries</p>
                  </div>
                  <Link
                    to="/applications"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    View all
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {data.recent.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
                    <CircleDot className="h-6 w-6 text-slate-300" />
                    <p className="text-sm text-slate-500">No applications yet.</p>
                    <Link
                      to="/applications/new"
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Add one now
                    </Link>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {data.recent.map((application) => (
                      <li key={application.id}>
                        <Link
                          to={`/applications/${application.id}`}
                          className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                            {application.companyName.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {application.title}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {application.companyName}
                              {application.location ? ` · ${application.location}` : ''}
                            </p>
                          </div>
                          <div className="hidden sm:block">
                            <StatusBadge status={application.status} />
                          </div>
                          <span className="w-20 text-right text-xs text-slate-400">
                            {application.appliedOn ? formatDate(application.appliedOn) : timeAgo(application.createdAt)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          <Card className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Search className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Looking for something specific?</p>
                <p className="text-xs text-slate-500">
                  Search by company or role, then filter by stage.
                </p>
              </div>
            </div>
            <Link to="/applications">
              <Button variant="secondary">Browse applications</Button>
            </Link>
          </Card>
        </div>
      ) : null}
    </>
  )
}
