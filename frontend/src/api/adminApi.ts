import { api } from '../lib/api'
import type { AdminUser } from '../types/api'

export async function fetchUsers(): Promise<AdminUser[]> {
  const { data } = await api.get<AdminUser[]>('/admin/users')
  return data
}
