import type { AccountOption, Category, ImportBatch, Page, Tag, Transaction, TransactionInput, TransferInput } from '../types/transactions.types'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1'
type ApiResult<T> = { success: boolean; data?: T; error?: { message?: string } }
export type TransactionFilters = { page: number; pageSize: number; search?: string; accountId?: string; categoryId?: string; tagId?: string; transactionType?: string; status?: string; startDate?: string; endDate?: string; minAmount?: string; maxAmount?: string; sortBy?: string; sortOrder?: string }

function queryString(organizationId: string, values: Record<string, string | number | undefined>) {
  const query = new URLSearchParams({ organizationId })
  for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== '') query.set(key, String(value))
  return `?${query}`
}
async function request<T>(path: string, token: string, organizationId: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${apiBaseUrl}/transactions${path}${path.includes('?') ? '&' : '?'}organizationId=${encodeURIComponent(organizationId)}`, {
    method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const result = response.status === 204 ? null : await response.json() as ApiResult<T>
  if (!response.ok || (result && (!result.success || result.data === undefined))) throw new Error(result?.error?.message ?? 'Request could not be completed.')
  return result ? result.data as T : undefined as T
}

export const listTransactions = (token: string, organizationId: string, filters: TransactionFilters) => {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== '') query.set(key, String(value))
  return request<Page<Transaction>>(`/?${query}`, token, organizationId)
}
export const getTransaction = (token: string, organizationId: string, id: string) => request<Transaction>(`/${id}`, token, organizationId)
export const createTransaction = (token: string, organizationId: string, input: TransactionInput) => request<Transaction>('/', token, organizationId, 'POST', input)
export const updateTransaction = (token: string, organizationId: string, id: string, input: Partial<TransactionInput> & { status?: string }) => request<Transaction>(`/${id}`, token, organizationId, 'PATCH', input)
export const cancelTransaction = (token: string, organizationId: string, id: string) => request<Transaction>(`/${id}`, token, organizationId, 'DELETE')
export const createTransfer = (token: string, organizationId: string, input: TransferInput) => request<{ transferGroupId: string; outgoing: Transaction; incoming: Transaction }>('/transfers', token, organizationId, 'POST', input)
export const listCategories = (token: string, organizationId: string, includeInactive = false) => request<Category[]>(`/categories${includeInactive ? '?includeInactive=true' : ''}`, token, organizationId)
export const createCategory = (token: string, organizationId: string, input: { name: string; type: Category['type']; description?: string; color?: string }) => request<Category>('/categories', token, organizationId, 'POST', input)
export const updateCategory = (token: string, organizationId: string, id: string, input: Partial<{ name: string; type: Category['type']; description: string | null; color: string | null; icon: string | null }>) => request<Category>(`/categories/${id}`, token, organizationId, 'PATCH', input)
export const deactivateCategory = (token: string, organizationId: string, id: string) => request<Category>(`/categories/${id}`, token, organizationId, 'DELETE')
export const listTags = (token: string, organizationId: string) => request<Tag[]>('/tags', token, organizationId)
export const createTag = (token: string, organizationId: string, name: string) => request<Tag>('/tags', token, organizationId, 'POST', { name })

export async function listAccountOptions(token: string, organizationId: string) {
  const response = await fetch(`${apiBaseUrl}/accounts${queryString(organizationId, { page: 1, pageSize: 100, status: 'ACTIVE' })}`, { headers: { Authorization: `Bearer ${token}` } })
  const result = await response.json() as ApiResult<{ items: AccountOption[] }>
  if (!response.ok || !result.success || !result.data) throw new Error(result.error?.message ?? 'Unable to load accounts.')
  return result.data.items
}

export async function importCsv(token: string, organizationId: string, accountId: string, file: File): Promise<ImportBatch> {
  if (file.size > 5 * 1024 * 1024) throw new Error('CSV files must be 5 MiB or smaller.')
  const query = queryString(organizationId, { accountId, fileName: file.name })
  const response = await fetch(`${apiBaseUrl}/transactions/import${query}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'text/csv' }, body: await file.text() })
  const result = await response.json() as ApiResult<ImportBatch>
  if (!response.ok || !result.success || !result.data) throw new Error(result.error?.message ?? 'CSV import failed.')
  return result.data
}

export async function downloadCsv(token: string, organizationId: string, filters: Omit<TransactionFilters, 'page' | 'pageSize'>) {
  const response = await fetch(`${apiBaseUrl}/transactions/export${queryString(organizationId, filters)}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) { const result = await response.json() as ApiResult<never>; throw new Error(result.error?.message ?? 'CSV export failed.') }
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a'); link.href = url; link.download = 'transactions.csv'; link.click(); URL.revokeObjectURL(url)
}
