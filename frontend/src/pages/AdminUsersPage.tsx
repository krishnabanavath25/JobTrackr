import { useQuery } from '@tanstack/react-query'
import { ShieldCheck, Users } from 'lucide-react'
import { fetchUsers } from '../api/adminApi'
import { PageHeader } from '../components/PageHeader'
import { Card, EmptyState, ErrorState, SkeletonRows } from '../components/ui/Feedback'
import { getErrorMessage } from '../lib/api'
import { formatDateTime, initials } from '../lib/format'
import { queryKeys } from '../lib/queryKeys'

export function AdminUsersPage() {
  const query = useQuery({ queryKey: queryKeys.adminUsers, queryFn: fetchUsers })

  return (
    <>
      <PageHeader
        title="Users"
        subtitle="Everyone with a JobTrackr account."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin only
          </span>
        }
      />

      <Card className="overflow-hidden">
        {query.isError ? (
          <ErrorState
            message={getErrorMessage(query.error, 'Could not load users.')}
            onRetry={() => void query.refetch()}
          />
        ) : query.isLoading ? (
          <SkeletonRows rows={4} />
        ) : query.data && query.data.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No users yet"
            description="Accounts created through the registration page will show up here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th scope="col" className="px-5 py-3">User</th>
                  <th scope="col" className="px-5 py-3">Email</th>
                  <th scope="col" className="hidden px-5 py-3 sm:table-cell">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {query.data?.map((user) => (
                  <tr key={user.id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                          {initials(user.fullName || user.email)}
                        </div>
                        <span className="font-medium text-slate-900">{user.fullName}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{user.email}</td>
                    <td className="hidden px-5 py-3.5 text-slate-500 sm:table-cell">
                      {formatDateTime(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
