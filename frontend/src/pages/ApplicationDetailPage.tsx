import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  ExternalLink,
  MapPin,
  Pencil,
  RefreshCw,
  Trash2,
  Wallet,
} from 'lucide-react'
import {
  changeApplicationStatus,
  deleteApplication,
  fetchApplication,
} from '../api/applicationsApi'
import { StatusBadge, WorkModeBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card, ErrorState, PageSpinner } from '../components/ui/Feedback'
import { Select } from '../components/ui/Field'
import { ConfirmDialog } from '../components/ui/Modal'
import { useToast } from '../components/ui/toastContext'
import { getErrorMessage } from '../lib/api'
import { formatDate, formatDateTime, formatSalaryRange, timeAgo } from '../lib/format'
import { queryKeys } from '../lib/queryKeys'
import { APPLICATION_STATUSES } from '../types/api'
import type { ApplicationStatus } from '../types/api'

function DetailRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
        {icon}
      </div>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-0.5 truncate text-sm font-medium text-slate-900">{children}</dd>
      </div>
    </div>
  )
}

export function ApplicationDetailPage() {
  const { id } = useParams()
  const applicationId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()

  const [nextStatus, setNextStatus] = useState<ApplicationStatus | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const query = useQuery({
    queryKey: queryKeys.application(applicationId),
    queryFn: () => fetchApplication(applicationId),
    enabled: Number.isInteger(applicationId) && applicationId > 0,
  })

  const statusMutation = useMutation({
    mutationFn: (status: ApplicationStatus) => changeApplicationStatus(applicationId, status),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.application(applicationId), updated)
      void queryClient.invalidateQueries({ queryKey: queryKeys.applicationList })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      setNextStatus(null)
      toast.success(`Status moved to ${updated.status}.`)
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Could not change the status.')),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteApplication(applicationId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: queryKeys.application(applicationId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.applicationList })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
      toast.success('Application deleted.')
      navigate('/applications', { replace: true })
    },
    onError: (error) => {
      setConfirmDelete(false)
      toast.error(getErrorMessage(error, 'Could not delete this application.'))
    },
  })

  if (!Number.isInteger(applicationId) || applicationId <= 0) {
    return <ErrorState message="That application id is not valid." />
  }

  if (query.isLoading) return <PageSpinner label="Loading application…" />

  if (query.isError || !query.data) {
    return (
      <>
        <Link
          to="/applications"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to applications
        </Link>
        <Card>
          <ErrorState
            message={getErrorMessage(query.error, 'Could not load this application.')}
            onRetry={() => void query.refetch()}
          />
        </Card>
      </>
    )
  }

  const application = query.data
  const selectedStatus = nextStatus ?? application.status
  const statusChanged = selectedStatus !== application.status

  return (
    <>
      <Link
        to="/applications"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to applications
      </Link>

      <Card className="mb-6 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white">
              {application.companyName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {application.title}
                </h1>
                <StatusBadge status={application.status} />
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {application.companyName}
                </span>
                {application.location ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {application.location}
                  </span>
                ) : null}
                <WorkModeBadge mode={application.workMode} />
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {application.jobUrl ? (
              <a href={application.jobUrl} target="_blank" rel="noreferrer noopener">
                <Button variant="secondary" icon={<ExternalLink className="h-4 w-4" />}>
                  Posting
                </Button>
              </a>
            ) : null}
            <Link to={`/applications/${application.id}/edit`}>
              <Button variant="secondary" icon={<Pencil className="h-4 w-4" />}>
                Edit
              </Button>
            </Link>
            <Button
              variant="ghost"
              onClick={() => setConfirmDelete(true)}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              icon={<Trash2 className="h-4 w-4" />}
            >
              Delete
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Details</h2>
            <dl className="mt-4 grid gap-5 sm:grid-cols-2">
              <DetailRow icon={<CalendarDays className="h-4 w-4" />} label="Applied on">
                {formatDate(application.appliedOn)}
              </DetailRow>
              <DetailRow icon={<Wallet className="h-4 w-4" />} label="Salary">
                {formatSalaryRange(application.salaryMin, application.salaryMax)}
              </DetailRow>
              <DetailRow icon={<Building2 className="h-4 w-4" />} label="Source">
                {application.source || '—'}
              </DetailRow>
              <DetailRow icon={<MapPin className="h-4 w-4" />} label="Location">
                {application.location || '—'}
              </DetailRow>
            </dl>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Job description</h2>
            {application.jobDescription ? (
              <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-600">
                {application.jobDescription}
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-400">No description saved.</p>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-900">Notes</h2>
            {application.notes ? (
              <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-600">
                {application.notes}
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-400">No notes yet.</p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900">Move to stage</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Every change is recorded in the timeline.
            </p>
            <div className="mt-3 space-y-2">
              <Select
                value={selectedStatus}
                onChange={(event) => setNextStatus(event.target.value as ApplicationStatus)}
                aria-label="Application status"
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
              <Button
                className="w-full"
                onClick={() => nextStatus && statusMutation.mutate(nextStatus)}
                disabled={!statusChanged || statusMutation.isPending}
                loading={statusMutation.isPending}
                icon={<RefreshCw className="h-4 w-4" />}
              >
                Update status
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900">Timeline</h2>
            <ol className="mt-4 space-y-4">
              {application.history.map((entry, index) => (
                <li key={`${entry.changedAt}-${index}`} className="relative flex gap-3">
                  {index < application.history.length - 1 ? (
                    <span
                      className="absolute top-6 left-[5px] h-[calc(100%-4px)] w-px bg-slate-200"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span
                    className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-500 ring-4 ring-indigo-50"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {entry.fromStatus
                        ? `${entry.fromStatus} → ${entry.toStatus}`
                        : `Added as ${entry.toStatus}`}
                    </p>
                    <p className="text-xs text-slate-500" title={formatDateTime(entry.changedAt)}>
                      {timeAgo(entry.changedAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-slate-900">Record</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Created</dt>
                <dd className="font-medium text-slate-700">{formatDateTime(application.createdAt)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Last updated</dt>
                <dd className="font-medium text-slate-700">
                  {application.updatedAt ? formatDateTime(application.updatedAt) : '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Application ID</dt>
                <dd className="font-mono font-medium text-slate-700">#{application.id}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this application?"
        confirmLabel="Delete"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
        onClose={() => setConfirmDelete(false)}
      >
        <p>
          <span className="font-semibold text-slate-800">{application.title}</span> at{' '}
          {application.companyName} will be removed along with its status history. This
          cannot be undone.
        </p>
      </ConfirmDialog>
    </>
  )
}
