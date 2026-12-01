import { randomUUID } from 'node:crypto'
import type { PoolClient } from 'pg'
import { database } from '../../config/database.js'
import { DEFAULT_CATEGORIES, SORT_COLUMNS } from './transactions.constants.js'
import type { CategoryInput, TransactionFilters, TransactionInput, TransactionUpdateInput, TransferInput } from './transactions.types.js'

export class TransactionDomainError extends Error {
  constructor(readonly code: string, message: string, readonly status: number) { super(message) }
}
const missing = () => new TransactionDomainError('TRANSACTION_NOT_FOUND', 'Transaction not found.', 404)
const conflict = (code: string, message: string) => new TransactionDomainError(code, message, 409)
const invalid = (code: string, message: string) => new TransactionDomainError(code, message, 400)

export async function getOrganizationRole(organizationId: string, userId: string) {
  const result = await database.query<{ role: string }>(
    `SELECT m.role FROM organizations o JOIN organization_members m ON m.organization_id = o.id
     WHERE o.id = $1 AND o.status = 'active' AND m.user_id = $2 AND m.status = 'active'`, [organizationId, userId],
  )
  return result.rows[0]?.role
}

export async function accounts(organizationId: string) {
  const result = await database.query('SELECT id, name, currency, status FROM accounts WHERE organization_id = $1 ORDER BY name', [organizationId])
  return result.rows
}

export async function seedDefaultCategories(organizationId: string) {
  for (const category of DEFAULT_CATEGORIES) {
    await database.query(
      `INSERT INTO categories (organization_id, name, type, color, icon, is_default)
       VALUES ($1, $2, $3::category_type, $4, $5, TRUE) ON CONFLICT DO NOTHING`,
      [organizationId, category.name, category.type, category.color, category.icon],
    )
  }
}

export async function listCategories(organizationId: string, type?: string, includeInactive = false) {
  const result = await database.query(
    `SELECT id, organization_id, name, type, description, color, icon, is_default, is_active, created_at, updated_at
     FROM categories WHERE organization_id = $1 AND ($2::category_type IS NULL OR type = $2::category_type)
       AND ($3::boolean OR is_active = TRUE) ORDER BY type, is_default DESC, name`, [organizationId, type ?? null, includeInactive],
  )
  return result.rows
}

export async function createCategory(organizationId: string, input: CategoryInput) {
  const result = await database.query(
    `INSERT INTO categories (organization_id, name, type, description, color, icon)
     VALUES ($1, $2, $3::category_type, $4, $5, $6)
     RETURNING id, organization_id, name, type, description, color, icon, is_default, is_active, created_at, updated_at`,
    [organizationId, input.name, input.type, input.description ?? null, input.color ?? null, input.icon ?? null],
  )
  return result.rows[0]
}

export async function updateCategory(organizationId: string, id: string, input: Partial<CategoryInput>) {
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const before = await client.query<{ id: string; type: string }>('SELECT id, type FROM categories WHERE organization_id = $1 AND id = $2 AND is_active = TRUE FOR UPDATE', [organizationId, id])
    if (!before.rows[0]) { await client.query('ROLLBACK'); return undefined }
    if (input.type && input.type !== before.rows[0].type) {
      const used = await client.query('SELECT 1 FROM transactions WHERE organization_id = $1 AND category_id = $2 LIMIT 1', [organizationId, id])
      if (used.rows[0]) throw conflict('CATEGORY_IN_USE', 'Category type cannot change while transactions use it.')
    }
    const fields: Array<[keyof CategoryInput, string, string?]> = [['name', 'name'], ['type', 'type', '::category_type'], ['description', 'description'], ['color', 'color'], ['icon', 'icon']]
    const values: unknown[] = [organizationId, id]
    const sets: string[] = []
    for (const [key, column, cast = ''] of fields) if (input[key] !== undefined) { values.push(input[key]); sets.push(`${column} = $${values.length}${cast}`) }
    sets.push('updated_at = NOW()')
    const result = await client.query(
      `UPDATE categories SET ${sets.join(', ')} WHERE organization_id = $1 AND id = $2
       RETURNING id, organization_id, name, type, description, color, icon, is_default, is_active, created_at, updated_at`, values,
    )
    await client.query('COMMIT')
    return result.rows[0]
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}

export async function deactivateCategory(organizationId: string, id: string) {
  const result = await database.query(
    'UPDATE categories SET is_active = FALSE, updated_at = NOW() WHERE organization_id = $1 AND id = $2 AND is_active = TRUE RETURNING id, organization_id, name, type, description, color, icon, is_default, is_active, created_at, updated_at', [organizationId, id],
  )
  return result.rows[0]
}

export async function listTags(organizationId: string) {
  const result = await database.query('SELECT id, organization_id, name, created_at FROM transaction_tags WHERE organization_id = $1 ORDER BY name', [organizationId])
  return result.rows
}

export async function createTag(organizationId: string, name: string) {
  const result = await database.query('INSERT INTO transaction_tags (organization_id, name) VALUES ($1, $2) RETURNING id, organization_id, name, created_at', [organizationId, name])
  return result.rows[0]
}

function whereFor(organizationId: string, filters: Partial<TransactionFilters>) {
  const clauses = ['t.organization_id = $1']
  const values: unknown[] = [organizationId]
  const add = (clause: string, value: unknown) => { values.push(value); clauses.push(clause.replace('?', `$${values.length}`)) }
  if (filters.accountId) add('t.account_id = ?', filters.accountId)
  if (filters.categoryId) add('t.category_id = ?', filters.categoryId)
  if (filters.transactionType) add('t.transaction_type = ?::transaction_type', filters.transactionType)
  if (filters.status) add('t.status = ?::transaction_status', filters.status)
  if (filters.startDate) add('t.transaction_date >= ?::timestamptz', filters.startDate)
  if (filters.endDate) add('t.transaction_date <= ?::timestamptz', filters.endDate)
  if (filters.minAmount) add('t.amount >= ?::numeric', filters.minAmount)
  if (filters.maxAmount) add('t.amount <= ?::numeric', filters.maxAmount)
  if (filters.search) { values.push(`%${filters.search}%`); clauses.push(`(t.merchant ILIKE $${values.length} OR t.description ILIKE $${values.length} OR t.reference_number ILIKE $${values.length} OR a.name ILIKE $${values.length})`) }
  if (filters.tagId) { values.push(filters.tagId); clauses.push(`EXISTS (SELECT 1 FROM transaction_tag_assignments ta WHERE ta.organization_id = t.organization_id AND ta.transaction_id = t.id AND ta.tag_id = $${values.length})`) }
  return { where: clauses.join(' AND '), values }
}

const listSelect = `SELECT t.id, t.organization_id, t.account_id, a.name AS account_name, t.category_id, c.name AS category_name,
  t.import_batch_id, t.transfer_group_id, t.transfer_direction, t.amount::text AS amount, t.currency, t.transaction_type,
  t.merchant, t.description, t.transaction_date, t.source, t.status, t.reference_number, t.created_by, t.created_at, t.updated_at,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('id', tg.id, 'name', tg.name) ORDER BY tg.name)
    FROM transaction_tag_assignments ta JOIN transaction_tags tg ON tg.id = ta.tag_id AND tg.organization_id = ta.organization_id
    WHERE ta.organization_id = t.organization_id AND ta.transaction_id = t.id), '[]'::jsonb) AS tags
  FROM transactions t JOIN accounts a ON a.id = t.account_id AND a.organization_id = t.organization_id
  LEFT JOIN categories c ON c.id = t.category_id AND c.organization_id = t.organization_id`

export async function listTransactions(organizationId: string, filters: TransactionFilters) {
  const { where, values } = whereFor(organizationId, filters)
  const count = await database.query<{ count: string }>(
    `SELECT count(*) FROM transactions t JOIN accounts a ON a.id = t.account_id AND a.organization_id = t.organization_id
     LEFT JOIN categories c ON c.id = t.category_id AND c.organization_id = t.organization_id WHERE ${where}`, values,
  )
  const summaries = await database.query<{ currency: string; income: string; expense: string }>(
    `SELECT t.currency, COALESCE(sum(t.amount) FILTER (WHERE t.transaction_type = 'INCOME' AND t.status <> 'CANCELLED'), 0)::text AS income,
      COALESCE(sum(t.amount) FILTER (WHERE t.transaction_type = 'EXPENSE' AND t.status <> 'CANCELLED'), 0)::text AS expense
     FROM transactions t JOIN accounts a ON a.id = t.account_id AND a.organization_id = t.organization_id
     LEFT JOIN categories c ON c.id = t.category_id AND c.organization_id = t.organization_id WHERE ${where} GROUP BY t.currency ORDER BY t.currency`, values,
  )
  const sort = SORT_COLUMNS[filters.sortBy]
  const rows = await database.query(
    `${listSelect} WHERE ${where} ORDER BY ${sort} ${filters.sortOrder.toUpperCase()} NULLS LAST, t.id DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, filters.pageSize, (filters.page - 1) * filters.pageSize],
  )
  return { items: rows.rows, pagination: { page: filters.page, pageSize: filters.pageSize, total: Number(count.rows[0]?.count ?? 0) }, summary: summaries.rows }
}

export async function getTransaction(organizationId: string, id: string, client: PoolClient | typeof database = database) {
  const result = await client.query(`${listSelect} WHERE t.organization_id = $1 AND t.id = $2`, [organizationId, id])
  return result.rows[0]
}

async function getActiveAccount(client: PoolClient, organizationId: string, accountId: string) {
  const result = await client.query<{ id: string; currency: string; status: string }>(
    "SELECT id, currency, status FROM accounts WHERE organization_id = $1 AND id = $2 AND status = 'ACTIVE' FOR SHARE", [organizationId, accountId],
  )
  return result.rows[0]
}
async function validateCategory(client: PoolClient, organizationId: string, categoryId: string | null | undefined, categoryType: string) {
  if (!categoryId) return
  const result = await client.query('SELECT id FROM categories WHERE organization_id = $1 AND id = $2 AND type = $3::category_type AND is_active = TRUE FOR SHARE', [organizationId, categoryId, categoryType])
  if (!result.rows[0]) throw invalid('INVALID_CATEGORY', 'Select an active category with a type matching the transaction.')
}
async function validateTags(client: PoolClient, organizationId: string, tagIds: string[]) {
  if (!tagIds.length) return
  const result = await client.query('SELECT id FROM transaction_tags WHERE organization_id = $1 AND id = ANY($2::uuid[])', [organizationId, [...new Set(tagIds)]])
  if (result.rows.length !== new Set(tagIds).size) throw invalid('INVALID_TAG', 'One or more tags do not belong to this organization.')
}
async function assignTags(client: PoolClient, organizationId: string, transactionId: string, tagIds: string[]) {
  for (const tagId of new Set(tagIds)) await client.query('INSERT INTO transaction_tag_assignments (organization_id, transaction_id, tag_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [organizationId, transactionId, tagId])
}
async function audit(client: PoolClient, organizationId: string, userId: string, action: string, entityId: string, metadata: object = {}) {
  await client.query(
    'INSERT INTO audit_logs (organization_id, user_id, action, entity_type, entity_id, description, metadata) VALUES ($1, $2, $3, $4, $5, $6, $7)',
    [organizationId, userId, action, 'transaction', entityId, action, JSON.stringify(metadata)],
  )
}
const snapshot = (row: Record<string, unknown>) => JSON.stringify(row)

export async function createTransaction(organizationId: string, userId: string, input: TransactionInput, source: 'MANUAL' | 'CSV' = 'MANUAL', importBatchId?: string) {
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const account = await getActiveAccount(client, organizationId, input.accountId)
    if (!account) throw invalid('INVALID_ACCOUNT', 'Select an active account belonging to this organization.')
    if (account.currency.trim() !== input.currency) throw invalid('CURRENCY_MISMATCH', 'Transaction currency must match the selected account currency.')
    await validateCategory(client, organizationId, input.categoryId, input.transactionType)
    await validateTags(client, organizationId, input.tagIds ?? [])
    const inserted = await client.query(
      `INSERT INTO transactions (organization_id, account_id, category_id, import_batch_id, amount, currency, transaction_type, merchant, description, transaction_date, source, status, reference_number, created_by)
       VALUES ($1,$2,$3,$4,$5::numeric,$6,$7::transaction_type,$8,$9,$10::timestamptz,$11::transaction_source,$12::transaction_status,$13,$14) RETURNING id`,
      [organizationId, input.accountId, input.categoryId ?? null, importBatchId ?? null, input.amount, input.currency, input.transactionType, input.merchant ?? null, input.description ?? null, input.transactionDate, source, input.status ?? 'COMPLETED', input.referenceNumber ?? null, userId],
    )
    const id = inserted.rows[0]?.id as string
    await assignTags(client, organizationId, id, input.tagIds ?? [])
    await audit(client, organizationId, userId, 'transaction.created', id, { source })
    const result = await getTransaction(organizationId, id, client)
    await client.query('COMMIT')
    return result
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}

export async function updateTransaction(organizationId: string, id: string, userId: string, input: TransactionUpdateInput) {
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const locked = await client.query('SELECT * FROM transactions WHERE organization_id = $1 AND id = $2 FOR UPDATE', [organizationId, id])
    const previous = locked.rows[0] as Record<string, unknown> | undefined
    if (!previous) throw missing()
    const oldStatus = String(previous.status)
    if (oldStatus === 'CANCELLED') throw conflict('TRANSACTION_CANCELLED', 'Cancelled transactions cannot be changed.')
    if (input.status && input.status !== oldStatus && !(oldStatus === 'PENDING' || oldStatus === 'COMPLETED' && input.status === 'CANCELLED')) {
      throw conflict('INVALID_STATUS_TRANSITION', `A ${oldStatus.toLowerCase()} transaction cannot transition to ${input.status.toLowerCase()}.`)
    }
    const nextType = (input.transactionType ?? previous.transaction_type) as string
    const nextCategory = input.categoryId === undefined ? previous.category_id as string | null : input.categoryId
    if (input.currency !== undefined || input.accountId !== undefined) {
      const account = await getActiveAccount(client, organizationId, input.accountId ?? String(previous.account_id))
      if (!account) throw invalid('INVALID_ACCOUNT', 'Select an active account belonging to this organization.')
      if (account.currency.trim() !== (input.currency ?? String(previous.currency).trim())) throw invalid('CURRENCY_MISMATCH', 'Transaction currency must match its account currency.')
    }
    await validateCategory(client, organizationId, nextCategory, nextType)
    if (input.tagIds !== undefined) await validateTags(client, organizationId, input.tagIds)
    const fields: Array<[keyof TransactionInput | 'status', string, string?]> = [
      ['accountId', 'account_id'], ['categoryId', 'category_id'], ['amount', 'amount', '::numeric'], ['currency', 'currency'], ['transactionType', 'transaction_type', '::transaction_type'],
      ['merchant', 'merchant'], ['description', 'description'], ['transactionDate', 'transaction_date', '::timestamptz'], ['status', 'status', '::transaction_status'], ['referenceNumber', 'reference_number'],
    ]
    const values: unknown[] = [organizationId, id]
    const sets: string[] = []
    for (const [key, column, cast = ''] of fields) if (input[key] !== undefined) { values.push(input[key]); sets.push(`${column} = $${values.length}${cast}`) }
    sets.push('updated_at = NOW()')
    await client.query(`UPDATE transactions SET ${sets.join(', ')} WHERE organization_id = $1 AND id = $2`, values)
    if (input.tagIds !== undefined) {
      await client.query('DELETE FROM transaction_tag_assignments WHERE organization_id = $1 AND transaction_id = $2', [organizationId, id])
      await assignTags(client, organizationId, id, input.tagIds)
    }
    const current = await getTransaction(organizationId, id, client)
    await client.query('INSERT INTO transaction_revisions (organization_id, transaction_id, changed_by, previous_data, new_data) VALUES ($1,$2,$3,$4::jsonb,$5::jsonb)', [organizationId, id, userId, snapshot(previous), snapshot(current as Record<string, unknown>)])
    await audit(client, organizationId, userId, 'transaction.updated', id)
    await client.query('COMMIT')
    return current
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}

export async function cancelTransaction(organizationId: string, id: string, userId: string) {
  return updateTransaction(organizationId, id, userId, { status: 'CANCELLED' })
}

export async function createTransfer(organizationId: string, userId: string, input: TransferInput) {
  const client = await database.connect()
  const groupId = randomUUID()
  try {
    await client.query('BEGIN')
    const accountRows = await client.query<{ id: string; currency: string }>(
      "SELECT id, currency FROM accounts WHERE organization_id = $1 AND id = ANY($2::uuid[]) AND status = 'ACTIVE' ORDER BY id FOR UPDATE",
      [organizationId, [input.sourceAccountId, input.destinationAccountId]],
    )
    if (accountRows.rows.length !== 2) throw invalid('INVALID_TRANSFER_ACCOUNT', 'Both transfer accounts must be active and belong to this organization.')
    const source = accountRows.rows.find((row) => row.id === input.sourceAccountId)
    const destination = accountRows.rows.find((row) => row.id === input.destinationAccountId)
    if (!source || !destination) throw invalid('INVALID_TRANSFER_ACCOUNT', 'Both transfer accounts must be active and belong to this organization.')
    if (source.currency.trim() !== destination.currency.trim()) throw invalid('CROSS_CURRENCY_TRANSFER', 'Cross-currency transfers are not supported.')
    const transactionIds: string[] = []
    for (const [accountId, direction, label] of [[input.sourceAccountId, 'OUTGOING', 'Transfer out'], [input.destinationAccountId, 'INCOMING', 'Transfer in']] as const) {
      const result = await client.query(
        `INSERT INTO transactions (organization_id, account_id, amount, currency, transaction_type, transfer_group_id, transfer_direction, merchant, description, transaction_date, source, status, reference_number, created_by)
         VALUES ($1,$2,$3::numeric,$4,'TRANSFER'::transaction_type,$5,$6::transfer_direction,$7,$8,$9::timestamptz,'MANUAL'::transaction_source,'COMPLETED'::transaction_status,$10,$11) RETURNING id`,
        [organizationId, accountId, input.amount, source.currency.trim(), groupId, direction, label, input.description ?? null, input.transactionDate, input.referenceNumber ?? null, userId],
      )
      transactionIds.push(result.rows[0]?.id as string)
    }
    const incoming = await getTransaction(organizationId, transactionIds[1] ?? '', client)
    const outgoing = await getTransaction(organizationId, transactionIds[0] ?? '', client)
    await audit(client, organizationId, userId, 'transfer.created', transactionIds[0] as string, { groupId, counterpartId: transactionIds[1] })
    await client.query('COMMIT')
    return { transferGroupId: groupId, outgoing, incoming }
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}

export async function revisions(organizationId: string, id: string) {
  const result = await database.query('SELECT id, transaction_id, changed_by, previous_data, new_data, created_at FROM transaction_revisions WHERE organization_id = $1 AND transaction_id = $2 ORDER BY created_at DESC', [organizationId, id])
  return result.rows
}

export async function transactionExists(organizationId: string, id: string) {
  const result = await database.query('SELECT 1 FROM transactions WHERE organization_id = $1 AND id = $2', [organizationId, id])
  return Boolean(result.rows[0])
}

export async function getImportBatch(organizationId: string, batchId: string) {
  const result = await database.query(
    'SELECT id, organization_id, account_id, file_name, total_rows, successful_rows, failed_rows, duplicate_rows, status, row_errors, created_by, created_at FROM transaction_import_batches WHERE organization_id = $1 AND id = $2', [organizationId, batchId],
  )
  return result.rows[0]
}

export async function listExportPage(organizationId: string, filters: Partial<TransactionFilters>, offset: number, limit: number) {
  const { where, values } = whereFor(organizationId, filters)
  const sortBy = filters.sortBy ?? 'transactionDate'
  const sort = SORT_COLUMNS[sortBy]
  const sortOrder = (filters.sortOrder ?? 'desc').toUpperCase()
  const result = await database.query(
    `${listSelect} WHERE ${where} ORDER BY ${sort} ${sortOrder} NULLS LAST, t.id DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, limit, offset],
  )
  return result.rows
}
