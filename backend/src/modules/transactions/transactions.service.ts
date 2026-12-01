import * as repository from './transactions.repository.js'
import { importCsv } from './import/transactions-import.js'
import type { CategoryInput, TransactionFilters, TransactionInput, TransactionUpdateInput, TransferInput } from './transactions.types.js'

export class TransactionsError extends Error {
  constructor(readonly code: string, message: string, readonly status: number) { super(message) }
}
const missing = () => new TransactionsError('RESOURCE_NOT_FOUND', 'Resource not found.', 404)
const duplicate = (kind: string) => new TransactionsError(`DUPLICATE_${kind.toUpperCase()}`, `A ${kind} with this name already exists in the organization.`, 409)

async function authorize(organizationId: string, userId: string, write = false) {
  const role = await repository.getOrganizationRole(organizationId, userId)
  if (!role || !['owner', 'admin', 'member'].includes(role) || (write && role === 'member')) throw missing()
}
function isUniqueViolation(error: unknown) { return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505' }

export async function listTransactions(organizationId: string, userId: string, filters: TransactionFilters) {
  await authorize(organizationId, userId)
  return repository.listTransactions(organizationId, filters)
}
export async function getTransaction(organizationId: string, id: string, userId: string) {
  await authorize(organizationId, userId)
  const result = await repository.getTransaction(organizationId, id)
  if (!result) throw missing()
  return result
}
export async function createTransaction(organizationId: string, userId: string, input: TransactionInput) {
  await authorize(organizationId, userId, true)
  return repository.createTransaction(organizationId, userId, input)
}
export async function updateTransaction(organizationId: string, id: string, userId: string, input: TransactionUpdateInput) {
  await authorize(organizationId, userId, true)
  return repository.updateTransaction(organizationId, id, userId, input)
}
export async function cancelTransaction(organizationId: string, id: string, userId: string) {
  await authorize(organizationId, userId, true)
  return repository.cancelTransaction(organizationId, id, userId)
}
export async function transfer(organizationId: string, userId: string, input: TransferInput) {
  await authorize(organizationId, userId, true)
  return repository.createTransfer(organizationId, userId, input)
}
export async function categories(organizationId: string, userId: string, type?: string, includeInactive = false) {
  await authorize(organizationId, userId)
  await repository.seedDefaultCategories(organizationId)
  return repository.listCategories(organizationId, type, includeInactive)
}
export async function createCategory(organizationId: string, userId: string, input: CategoryInput) {
  await authorize(organizationId, userId, true)
  try { return await repository.createCategory(organizationId, input) } catch (error) { if (isUniqueViolation(error)) throw duplicate('category'); throw error }
}
export async function updateCategory(organizationId: string, id: string, userId: string, input: Partial<CategoryInput>) {
  await authorize(organizationId, userId, true)
  try { const result = await repository.updateCategory(organizationId, id, input); if (!result) throw missing(); return result } catch (error) { if (isUniqueViolation(error)) throw duplicate('category'); throw error }
}
export async function deactivateCategory(organizationId: string, id: string, userId: string) {
  await authorize(organizationId, userId, true)
  const result = await repository.deactivateCategory(organizationId, id)
  if (!result) throw missing()
  return result
}
export async function tags(organizationId: string, userId: string) {
  await authorize(organizationId, userId)
  return repository.listTags(organizationId)
}
export async function createTag(organizationId: string, userId: string, name: string) {
  await authorize(organizationId, userId, true)
  try { return await repository.createTag(organizationId, name) } catch (error) { if (isUniqueViolation(error)) throw duplicate('tag'); throw error }
}
export async function importTransactions(organizationId: string, userId: string, accountId: string, fileName: string, source: string) {
  await authorize(organizationId, userId, true)
  return importCsv(organizationId, userId, accountId, fileName, source)
}
export async function importBatch(organizationId: string, batchId: string, userId: string) {
  await authorize(organizationId, userId)
  const result = await repository.getImportBatch(organizationId, batchId)
  if (!result) throw missing()
  return result
}
export async function exportTransactions(organizationId: string, userId: string, filters: Partial<TransactionFilters>) {
  await authorize(organizationId, userId)
}
export async function revisions(organizationId: string, id: string, userId: string) {
  await authorize(organizationId, userId)
  if (!await repository.transactionExists(organizationId, id)) throw missing()
  return repository.revisions(organizationId, id)
}

export type { TransactionFilters }
