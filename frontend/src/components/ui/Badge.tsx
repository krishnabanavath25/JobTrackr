import { cn } from '../../lib/cn'
import type { ApplicationStatus, WorkMode } from '../../types/api'

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  Wishlist: 'bg-slate-100 text-slate-700 ring-slate-200',
  Applied: 'bg-sky-50 text-sky-700 ring-sky-200',
  Interview: 'bg-amber-50 text-amber-700 ring-amber-200',
  Offer: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
}

const STATUS_DOTS: Record<ApplicationStatus, string> = {
  Wishlist: 'bg-slate-400',
  Applied: 'bg-sky-500',
  Interview: 'bg-amber-500',
  Offer: 'bg-emerald-500',
  Rejected: 'bg-rose-500',
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
        STATUS_STYLES[status],
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOTS[status])} aria-hidden="true" />
      {status}
    </span>
  )
}

export function WorkModeBadge({ mode }: { mode: WorkMode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
      {mode}
    </span>
  )
}
