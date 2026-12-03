import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Save } from 'lucide-react'
import {
  createApplication,
  fetchApplication,
  updateApplication,
} from '../api/applicationsApi'
import { PageHeader } from '../components/PageHeader'
import { Button } from '../components/ui/Button'
import { Card, ErrorState, PageSpinner } from '../components/ui/Feedback'
import { Field, Input, Select, Textarea } from '../components/ui/Field'
import { useToast } from '../components/ui/toastContext'
import { getErrorMessage } from '../lib/api'
import { toDateInputValue } from '../lib/format'
import { queryKeys } from '../lib/queryKeys'
import { APPLICATION_STATUSES, WORK_MODES } from '../types/api'
import type { ApplicationDetail, ApplicationPayload } from '../types/api'

const schema = z
  .object({
    companyName: z
      .string()
      .trim()
      .min(1, 'Company name is required.')
      .max(200, 'Keep it under 200 characters.'),
    title: z
      .string()
      .trim()
      .min(1, 'Role title is required.')
      .max(200, 'Keep it under 200 characters.'),
    jobUrl: z
      .string()
      .trim()
      .max(1000, 'That URL is too long.')
      .refine(
        (value) => value === '' || /^https?:\/\/\S+$/i.test(value),
        'Enter a full URL starting with http:// or https://',
      )
      .optional(),
    location: z.string().trim().max(200, 'Keep it under 200 characters.').optional(),
    workMode: z.enum(WORK_MODES),
    status: z.enum(APPLICATION_STATUSES),
    salaryMin: z.number().min(0, 'Cannot be negative.').max(1_000_000_000).optional(),
    salaryMax: z.number().min(0, 'Cannot be negative.').max(1_000_000_000).optional(),
    source: z.string().trim().max(100, 'Keep it under 100 characters.').optional(),
    appliedOn: z.string().optional(),
    jobDescription: z.string().optional(),
    notes: z.string().optional(),
  })
  .refine(
    (values) =>
      values.salaryMin == null ||
      values.salaryMax == null ||
      values.salaryMax >= values.salaryMin,
    { path: ['salaryMax'], message: 'Max salary must be greater than or equal to min.' },
  )

type FormValues = z.infer<typeof schema>

const EMPTY_VALUES: FormValues = {
  companyName: '',
  title: '',
  jobUrl: '',
  location: '',
  workMode: 'Onsite',
  status: 'Wishlist',
  salaryMin: undefined,
  salaryMax: undefined,
  source: '',
  appliedOn: '',
  jobDescription: '',
  notes: '',
}

function toFormValues(detail: ApplicationDetail): FormValues {
  return {
    companyName: detail.companyName,
    title: detail.title,
    jobUrl: detail.jobUrl ?? '',
    location: detail.location ?? '',
    workMode: detail.workMode,
    status: detail.status,
    salaryMin: detail.salaryMin ?? undefined,
    salaryMax: detail.salaryMax ?? undefined,
    source: detail.source ?? '',
    appliedOn: toDateInputValue(detail.appliedOn),
    jobDescription: detail.jobDescription ?? '',
    notes: detail.notes ?? '',
  }
}

function toPayload(values: FormValues, includeStatus: boolean): ApplicationPayload {
  return {
    companyName: values.companyName.trim(),
    title: values.title.trim(),
    jobUrl: values.jobUrl?.trim() || null,
    location: values.location?.trim() || null,
    workMode: values.workMode,
    salaryMin: values.salaryMin ?? null,
    salaryMax: values.salaryMax ?? null,
    source: values.source?.trim() || null,
    // appliedOn: values.appliedOn
    //   ? new Date(`${values.appliedOn}T00:00:00`).toISOString()
    //   : null,
    appliedOn: values.appliedOn ? `${values.appliedOn}T00:00:00Z` : null,
    jobDescription: values.jobDescription?.trim() || null,
    notes: values.notes?.trim() || null,
    ...(includeStatus ? { status: values.status } : {}),
  }
}

/** Numbers arrive as strings from the DOM; empty means "not set", not zero. */
const emptyToUndefined = (value: unknown) =>
  value === '' || value === null || value === undefined ? undefined : Number(value)

export function ApplicationFormPage() {
  const { id } = useParams()
  const applicationId = id ? Number(id) : null
  const isEdit = applicationId !== null && Number.isInteger(applicationId)

  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const detailQuery = useQuery({
    queryKey: queryKeys.application(applicationId ?? 0),
    queryFn: () => fetchApplication(applicationId as number),
    enabled: isEdit,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_VALUES,
  })

  useEffect(() => {
    if (detailQuery.data) reset(toFormValues(detailQuery.data))
  }, [detailQuery.data, reset])

  const createMutation = useMutation({
    mutationFn: createApplication,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.applicationList })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id: targetId, payload }: { id: number; payload: ApplicationPayload }) =>
      updateApplication(targetId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.application(updated.id), updated)
      void queryClient.invalidateQueries({ queryKey: queryKeys.applicationList })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null)
    try {
      if (isEdit && applicationId !== null) {
        await updateMutation.mutateAsync({
          id: applicationId,
          payload: toPayload(values, false),
        })
        toast.success('Application updated.')
        navigate(`/applications/${applicationId}`)
      } else {
        const created = await createMutation.mutateAsync(toPayload(values, true))
        toast.success('Application created.')
        navigate(`/applications/${created.id}`)
      }
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Could not save this application.'))
    }
  })

  if (isEdit && detailQuery.isLoading) return <PageSpinner label="Loading application…" />

  if (isEdit && detailQuery.isError) {
    return (
      <>
        <BackLink />
        <Card>
          <ErrorState
            message={getErrorMessage(detailQuery.error, 'Could not load this application.')}
            onRetry={() => void detailQuery.refetch()}
          />
        </Card>
      </>
    )
  }

  return (
    <>
      <BackLink to={isEdit && applicationId ? `/applications/${applicationId}` : '/applications'} />

      <PageHeader
        title={isEdit ? 'Edit application' : 'New application'}
        subtitle={
          isEdit
            ? 'Update the details of this role.'
            : 'Capture the role now — you can refine the details later.'
        }
      />

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <Card className="p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-slate-900">Role & company</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            What the job is and where it sits in your pipeline.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field
              label="Company"
              htmlFor="companyName"
              error={errors.companyName?.message}
              required
            >
              <Input
                id="companyName"
                placeholder="Acme Corp"
                invalid={Boolean(errors.companyName)}
                {...register('companyName')}
              />
            </Field>

            <Field label="Role title" htmlFor="title" error={errors.title?.message} required>
              <Input
                id="title"
                placeholder="Senior React Developer"
                invalid={Boolean(errors.title)}
                {...register('title')}
              />
            </Field>

            <Field label="Location" htmlFor="location" error={errors.location?.message}>
              <Input id="location" placeholder="Pune, IN / Remote" {...register('location')} />
            </Field>

            <Field label="Work mode" htmlFor="workMode" error={errors.workMode?.message}>
              <Select id="workMode" {...register('workMode')}>
                {WORK_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </Select>
            </Field>

            {!isEdit ? (
              <Field
                label="Starting status"
                htmlFor="status"
                hint="New applications default to Wishlist."
                error={errors.status?.message}
              >
                <Select id="status" {...register('status')}>
                  {APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-slate-900">Application details</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Where you found it and what it pays.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field
              label="Job posting URL"
              htmlFor="jobUrl"
              error={errors.jobUrl?.message}
              className="sm:col-span-2"
            >
              <Input
                id="jobUrl"
                type="url"
                placeholder="https://company.com/careers/123"
                invalid={Boolean(errors.jobUrl)}
                {...register('jobUrl')}
              />
            </Field>

            <Field label="Source" htmlFor="source" error={errors.source?.message}>
              <Input id="source" placeholder="LinkedIn, referral, careers page…" {...register('source')} />
            </Field>

            <Field
              label="Applied on"
              htmlFor="appliedOn"
              error={errors.appliedOn?.message}
              hint="Leave blank to auto-fill when you mark it Applied."
            >
              <Input id="appliedOn" type="date" {...register('appliedOn')} />
            </Field>

            <Field label="Salary min (₹)" htmlFor="salaryMin" error={errors.salaryMin?.message}>
              <Input
                id="salaryMin"
                type="number"
                min={0}
                step={1000}
                placeholder="800000"
                invalid={Boolean(errors.salaryMin)}
                {...register('salaryMin', { setValueAs: emptyToUndefined })}
              />
            </Field>

            <Field label="Salary max (₹)" htmlFor="salaryMax" error={errors.salaryMax?.message}>
              <Input
                id="salaryMax"
                type="number"
                min={0}
                step={1000}
                placeholder="1400000"
                invalid={Boolean(errors.salaryMax)}
                {...register('salaryMax', { setValueAs: emptyToUndefined })}
              />
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-slate-900">Notes</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Job description, interview prep, recruiter names — anything useful later.
          </p>

          <div className="mt-5 space-y-4">
            <Field
              label="Job description"
              htmlFor="jobDescription"
              error={errors.jobDescription?.message}
            >
              <Textarea
                id="jobDescription"
                rows={5}
                placeholder="Paste the job description…"
                {...register('jobDescription')}
              />
            </Field>

            <Field label="Your notes" htmlFor="notes" error={errors.notes?.message}>
              <Textarea
                id="notes"
                rows={4}
                placeholder="Recruiter said they will revert by Friday…"
                {...register('notes')}
              />
            </Field>
          </div>
        </Card>

        {submitError ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700"
          >
            {submitError}
          </div>
        ) : null}

        <div className="flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end">
          <Button
            variant="secondary"
            onClick={() =>
              navigate(
                isEdit && applicationId
                  ? `/applications/${applicationId}`
                  : '/applications',
              )
            }
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            loading={isSubmitting || createMutation.isPending || updateMutation.isPending}
            icon={<Save className="h-4 w-4" />}
          >
            {isEdit ? 'Save changes' : 'Create application'}
          </Button>
        </div>
      </form>
    </>
  )
}

function BackLink({ to = '/applications' }: { to?: string }) {
  return (
    <Link
      to={to}
      className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800"
    >
      <ArrowLeft className="h-4 w-4" />
      Back
    </Link>
  )
}
