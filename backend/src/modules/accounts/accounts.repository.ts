import { database } from '../../config/database.js'
import type { AccountInput, BalanceInput } from './accounts.types.js'

export async function getOrganizationRole(organizationId: string, userId: string) {
  const result = await database.query<{ role: string }>(
    `SELECT m.role FROM organizations o JOIN organization_members m ON m.organization_id = o.id
     WHERE o.id = $1 AND o.status = 'active' AND m.user_id = $2 AND m.status = 'active'`, [organizationId, userId],
  )
  return result.rows[0]?.role
}

const accountColumns = `a.id, a.organization_id, a.account_type, a.name, a.institution_name,
  a.account_number_masked, a.currency, a.status, a.created_at, a.updated_at,
  b.balance AS current_balance, b.available_balance AS current_available_balance, b.recorded_at AS balance_recorded_at`
const latestBalance = `LEFT JOIN LATERAL (SELECT balance, available_balance, recorded_at FROM account_balances
  WHERE account_id = a.id ORDER BY recorded_at DESC, created_at DESC LIMIT 1) b ON TRUE`

export async function list(organizationId: string, options: { page: number; pageSize: number; search?: string | undefined; status?: string | undefined; accountType?: string | undefined }) {
  const values: unknown[] = [organizationId]
  const where = ['a.organization_id = $1']
  if (options.status) { values.push(options.status); where.push(`a.status = $${values.length}`) }
  if (options.accountType) { values.push(options.accountType); where.push(`a.account_type = $${values.length}`) }
  if (options.search) { values.push(`%${options.search}%`); where.push(`(a.name ILIKE $${values.length} OR a.institution_name ILIKE $${values.length})`) }
  const count = await database.query<{ count: string }>(`SELECT count(*) FROM accounts a WHERE ${where.join(' AND ')}`, values)
  values.push(options.pageSize, (options.page - 1) * options.pageSize)
  const rows = await database.query(
    `SELECT ${accountColumns} FROM accounts a ${latestBalance} WHERE ${where.join(' AND ')}
     ORDER BY a.created_at DESC, a.id LIMIT $${values.length - 1} OFFSET $${values.length}`, values,
  )
  return { items: rows.rows, pagination: { page: options.page, pageSize: options.pageSize, total: Number(count.rows[0]?.count ?? 0) } }
}

export async function get(organizationId: string, accountId: string) {
  const result = await database.query(`SELECT ${accountColumns} FROM accounts a ${latestBalance} WHERE a.organization_id = $1 AND a.id = $2`, [organizationId, accountId])
  return result.rows[0]
}

async function hasAccountTypeIdColumn() {
  const res = await database.query<{ exists: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'accounts' AND column_name = 'account_type_id'
     ) AS exists`,
  )
  return Boolean(res.rows[0]?.exists)
}

async function resolveAccountTypeId(accountType: string) {
  const existing = await database.query<{ id: string }>(
    `SELECT id FROM account_types WHERE UPPER(name) = UPPER($1) LIMIT 1`,
    [accountType],
  )
  if (existing.rows[0]?.id) return existing.rows[0].id
  const inserted = await database.query<{ id: string }>(
    `INSERT INTO account_types (name) VALUES ($1)
     ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [accountType],
  )
  const id = inserted.rows[0]?.id
  if (!id) throw new Error('Unable to resolve account type.')
  return id
}

export async function create(organizationId: string, input: AccountInput) {
  if (await hasAccountTypeIdColumn()) {
    const accountTypeId = await resolveAccountTypeId(input.accountType)
    const result = await database.query(
      `INSERT INTO accounts (organization_id, account_type_id, account_type, name, institution_name, account_number_masked, currency)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, organization_id, account_type, name, institution_name, account_number_masked, currency, status, created_at, updated_at`,
      [organizationId, accountTypeId, input.accountType, input.name, input.institutionName ?? null, input.accountNumberMasked ?? null, input.currency ?? 'INR'],
    )
    return result.rows[0]
  }
  const result = await database.query(
    `INSERT INTO accounts (organization_id, account_type, name, institution_name, account_number_masked, currency)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, organization_id, account_type, name, institution_name, account_number_masked, currency, status, created_at, updated_at`,
    [organizationId, input.accountType, input.name, input.institutionName ?? null, input.accountNumberMasked ?? null, input.currency ?? 'INR'],
  )
  return result.rows[0]
}

export async function update(organizationId: string, accountId: string, input: Partial<AccountInput>) {
  const fields: Array<[keyof AccountInput, string]> = [['name', 'name'], ['accountType', 'account_type'], ['institutionName', 'institution_name'], ['accountNumberMasked', 'account_number_masked'], ['currency', 'currency']]
  const values: unknown[] = [organizationId, accountId]
  const sets: string[] = []
  for (const [key, column] of fields) if (input[key] !== undefined) { values.push(input[key]); sets.push(`${column} = $${values.length}`) }
  if (input.accountType !== undefined && await hasAccountTypeIdColumn()) {
    const accountTypeId = await resolveAccountTypeId(input.accountType)
    values.push(accountTypeId)
    sets.push(`account_type_id = $${values.length}`)
  }
  sets.push('updated_at = NOW()')
  const result = await database.query(
    `UPDATE accounts SET ${sets.join(', ')} WHERE organization_id = $1 AND id = $2
     RETURNING id, organization_id, account_type, name, institution_name, account_number_masked, currency, status, created_at, updated_at`, values,
  )
  return result.rows[0]
}

export async function deactivate(organizationId: string, accountId: string) {
  const result = await database.query(
    `UPDATE accounts SET status = 'INACTIVE', updated_at = NOW() WHERE organization_id = $1 AND id = $2 AND status = 'ACTIVE'
     RETURNING id, organization_id, account_type, name, institution_name, account_number_masked, currency, status, created_at, updated_at`, [organizationId, accountId],
  )
  return result.rows[0]
}

export async function currentBalance(organizationId: string, accountId: string) {
  const result = await database.query(
    `SELECT a.id AS account_id, a.currency, b.id, b.balance, b.available_balance, b.recorded_at, b.source
     FROM accounts a LEFT JOIN LATERAL (SELECT id, balance, available_balance, recorded_at, source FROM account_balances
       WHERE account_id = a.id ORDER BY recorded_at DESC, created_at DESC LIMIT 1) b ON TRUE
     WHERE a.organization_id = $1 AND a.id = $2`, [organizationId, accountId],
  )
  return result.rows[0]
}

export async function history(organizationId: string, accountId: string, page: number, pageSize: number) {
  const count = await database.query<{ count: string }>(
    'SELECT count(*) FROM account_balances b JOIN accounts a ON a.id = b.account_id WHERE a.organization_id = $1 AND a.id = $2', [organizationId, accountId],
  )
  const rows = await database.query(
    `SELECT b.id, b.account_id, b.balance, b.available_balance, b.recorded_at, b.source, b.created_at
     FROM account_balances b JOIN accounts a ON a.id = b.account_id WHERE a.organization_id = $1 AND a.id = $2
     ORDER BY b.recorded_at DESC, b.created_at DESC LIMIT $3 OFFSET $4`, [organizationId, accountId, pageSize, (page - 1) * pageSize],
  )
  return { items: rows.rows, pagination: { page, pageSize, total: Number(count.rows[0]?.count ?? 0) } }
}

export async function recordBalance(organizationId: string, accountId: string, input: BalanceInput) {
  const client = await database.connect()
  try {
    await client.query('BEGIN')
    const account = await client.query("SELECT id FROM accounts WHERE organization_id = $1 AND id = $2 AND status = 'ACTIVE' FOR UPDATE", [organizationId, accountId])
    if (!account.rows[0]) { await client.query('ROLLBACK'); return undefined }
    const result = await client.query(
      `INSERT INTO account_balances (account_id, balance, available_balance, recorded_at, source)
       VALUES ($1, $2::numeric, $3::numeric, COALESCE($4::timestamptz, NOW()), $5)
       RETURNING id, account_id, balance, available_balance, recorded_at, source, created_at`,
      [accountId, input.balance, input.availableBalance ?? null, input.recordedAt ?? null, input.source ?? 'manual'],
    )
    await client.query('COMMIT')
    return result.rows[0]
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}
