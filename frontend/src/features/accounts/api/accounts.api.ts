import type { Account, AccountInput, Balance, Page } from '../types/accounts.types'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1'
type Result<T> = { success: boolean; data?: T; error?: { message?: string; details?: Array<{ path?: string; message?: string }> } }

async function request<T>(path: string, token: string, organizationId: string, method = 'GET', body?: unknown): Promise<T> {
  const separator = path.includes('?') ? '&' : '?'
  const response = await fetch(`${apiBaseUrl}/accounts${path}${separator}organizationId=${encodeURIComponent(organizationId)}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const result = response.status === 204 ? null : await response.json() as Result<T>
  if (!response.ok || (result && (!result.success || result.data === undefined))) {
    const detail = result?.error?.details?.map((d) => d.message).filter(Boolean).join(' ')
    throw new Error(detail || result?.error?.message || 'Request could not be completed.')
  }
  return result ? result.data as T : undefined as T
}

export const listAccounts = (token: string, orgId: string, filters: { search?: string; status?: string; accountType?: string; page?: number } = {}) => {
  const query = new URLSearchParams({ page: String(filters.page ?? 1), pageSize: '12' })
  if (filters.search) query.set('search', filters.search)
  if (filters.status) query.set('status', filters.status)
  if (filters.accountType) query.set('accountType', filters.accountType)
  return request<Page<Account>>(`/?${query}`, token, orgId)
}
export const getAccount = (token: string, orgId: string, id: string) => request<Account>(`/${id}`, token, orgId)
export const createAccount = (token: string, orgId: string, input: AccountInput) => request<Account>('/', token, orgId, 'POST', input)
export const updateAccount = (token: string, orgId: string, id: string, input: Partial<AccountInput>) => request<Account>(`/${id}`, token, orgId, 'PATCH', input)
export const deactivateAccount = (token: string, orgId: string, id: string) => request<Account>(`/${id}`, token, orgId, 'DELETE')
export const getCurrentBalance = (token: string, orgId: string, id: string) => request<{ account_id: string; currency: string; balance: string | null; available_balance: string | null; recorded_at: string | null; source: string | null }>(`/${id}/balance`, token, orgId)
export const getBalanceHistory = (token: string, orgId: string, id: string) => request<Page<Balance>>(`/${id}/history?page=1&pageSize=100`, token, orgId)
export const recordBalance = (token: string, orgId: string, id: string, balance: string, availableBalance?: string) => request<Balance>(`/${id}/balance`, token, orgId, 'POST', { balance, ...(availableBalance ? { availableBalance } : {}) })
