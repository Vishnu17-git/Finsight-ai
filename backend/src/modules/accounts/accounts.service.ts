import * as repository from './accounts.repository.js'
import type { AccountInput, BalanceInput } from './accounts.types.js'

export class AccountsError extends Error {
  constructor(readonly code: string, message: string, readonly status: number) { super(message) }
}
const notFound = () => new AccountsError('ACCOUNT_NOT_FOUND', 'Account not found.', 404)

async function authorize(organizationId: string, userId: string, write = false) {
  const role = await repository.getOrganizationRole(organizationId, userId)
  if (!role || (write && role !== 'owner' && role !== 'admin')) throw notFound()
}

export async function list(organizationId: string, userId: string, options: { page: number; pageSize: number; search?: string | undefined; status?: string | undefined; accountType?: string | undefined }) {
  await authorize(organizationId, userId)
  return repository.list(organizationId, options)
}

export async function create(organizationId: string, userId: string, input: AccountInput) {
  await authorize(organizationId, userId, true)
  return repository.create(organizationId, input)
}

export async function get(organizationId: string, accountId: string, userId: string) {
  await authorize(organizationId, userId)
  const account = await repository.get(organizationId, accountId)
  if (!account) throw notFound()
  return account
}

export async function update(organizationId: string, accountId: string, userId: string, input: Partial<AccountInput>) {
  await authorize(organizationId, userId, true)
  const account = await repository.update(organizationId, accountId, input)
  if (!account) throw notFound()
  return account
}

export async function deactivate(organizationId: string, accountId: string, userId: string) {
  await authorize(organizationId, userId, true)
  const account = await repository.deactivate(organizationId, accountId)
  if (!account) throw notFound()
  return account
}

export async function currentBalance(organizationId: string, accountId: string, userId: string) {
  await get(organizationId, accountId, userId)
  return repository.currentBalance(organizationId, accountId)
}

export async function history(organizationId: string, accountId: string, userId: string, page: number, pageSize: number) {
  await get(organizationId, accountId, userId)
  return repository.history(organizationId, accountId, page, pageSize)
}

export async function recordBalance(organizationId: string, accountId: string, userId: string, input: BalanceInput) {
  await authorize(organizationId, userId, true)
  const result = await repository.recordBalance(organizationId, accountId, input)
  if (!result) throw notFound()
  return result
}

