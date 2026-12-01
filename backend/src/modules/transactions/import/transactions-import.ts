import { database } from '../../../config/database.js'
import { z } from 'zod'
import type { TransactionDomainError } from '../transactions.repository.js'
import { parseCsv } from './csv-parser.js'
import { isSupportedCurrency } from '../transactions.constants.js'

type ImportError = { row: number; code: string; message: string }
type NormalizedRow = { row: number; amount: string; currency: string; transactionType: 'INCOME' | 'EXPENSE'; transactionDate: string; merchant: string | null; description: string | null; categoryId: string | null; referenceNumber: string | null; status: 'PENDING' | 'COMPLETED' }
const fail = (code: string, message: string, status: number): TransactionDomainError => Object.assign(new Error(message), { code, status }) as TransactionDomainError
const amountPattern = /^(?=.{1,21}$)\d{1,16}(\.\d{1,4})?$/
const requiredHeaders = ['date', 'amount', 'currency', 'type']
const isoDateTime = z.iso.datetime({ offset: true })
const headerNames: Record<string, string> = { transactiondate: 'date', date: 'date', transactiontype: 'type', type: 'type', merchant: 'merchant', description: 'description', category: 'category', currency: 'currency', amount: 'amount', status: 'status', referencenumber: 'referencenumber', reference: 'referencenumber' }

function normalizedDate(value: string) {
  const input = value.trim()
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(input)
  const dateText = dateOnly ? `${input}T00:00:00.000Z` : input
  if (!dateOnly && !isoDateTime.safeParse(input).success) return undefined
  const time = Date.parse(dateText)
  if (!Number.isFinite(time)) return undefined
  const parsed = new Date(time)
  if (dateOnly && parsed.toISOString().slice(0, 10) !== input) return undefined
  return parsed.toISOString()
}

export async function importCsv(organizationId: string, userId: string, accountId: string, fileName: string, source: string) {
  if (Buffer.byteLength(source, 'utf8') > 5 * 1024 * 1024) throw fail('IMPORT_TOO_LARGE', 'CSV files must be 5 MiB or smaller.', 413)
  if (!/\.csv$/i.test(fileName)) throw fail('INVALID_FILE_TYPE', 'Only CSV files can be imported.', 415)
  if (!source.trim()) throw fail('EMPTY_CSV', 'Select a CSV file that contains a header and at least one row.', 400)
  const parsed = parseCsv(source.replace(/^\uFEFF/, ''))
  const [headerRow, ...dataRows] = parsed
  if (!headerRow || !dataRows.length) throw fail('EMPTY_CSV', 'CSV must include a header and at least one transaction row.', 400)
  if (dataRows.length > 20000) throw fail('TOO_MANY_ROWS', 'A single CSV import may contain at most 20,000 data rows.', 413)
  const headers = headerRow.values.map((value) => headerNames[value.trim().toLowerCase().replace(/[^a-z]/g, '')] ?? '')
  if (new Set(headers).size !== headers.length || requiredHeaders.some((header) => !headers.includes(header))) {
    throw fail('INVALID_CSV_HEADERS', 'CSV needs unique Date, Amount, Currency, and Type columns. Optional: Merchant, Description, Category, Status, ReferenceNumber.', 400)
  }
  const headerIndex = new Map(headers.map((header, index) => [header, index]))
  const errors: ImportError[] = []
  const normalized: NormalizedRow[] = []
  const categoryCache = new Map<string, string | null>()
  const client = await database.connect()
  let batchId = ''
  try {
    await client.query('BEGIN')
    const account = await client.query<{ currency: string; status: string }>("SELECT currency, status FROM accounts WHERE organization_id = $1 AND id = $2 AND status = 'ACTIVE' FOR SHARE", [organizationId, accountId])
    if (!account.rows[0]) throw fail('INVALID_ACCOUNT', 'Select an active account belonging to this organization.', 400)
    const createdBatch = await client.query(
      `INSERT INTO transaction_import_batches (organization_id, account_id, file_name, total_rows, status, created_by)
       VALUES ($1,$2,$3,$4,'PROCESSING',$5) RETURNING id`,
      [organizationId, accountId, fileName.replace(/[\\/\r\n]/g, '_').slice(0, 255), dataRows.length, userId],
    )
    batchId = String(createdBatch.rows[0]?.id)
    await client.query('COMMIT')
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }

  for (const row of dataRows) {
    if (row.values.length !== headers.length) { errors.push({ row: row.row, code: 'INVALID_COLUMN_COUNT', message: `Expected ${headers.length} columns but found ${row.values.length}.` }); continue }
    const field = (name: string) => row.values[headerIndex.get(name) ?? -1]?.trim() ?? ''
    const currency = field('currency').toUpperCase()
    const transactionType = field('type').toUpperCase()
    const date = normalizedDate(field('date'))
    const value = field('amount')
    const merchant = field('merchant') || null
    const description = field('description') || null
    const referenceNumber = field('referencenumber') || null
    const status = (field('status') || 'COMPLETED').toUpperCase()
    const problems: string[] = []
    if (!amountPattern.test(value) || !/[1-9]/.test(value)) problems.push('Amount must be a positive decimal with up to four fractional digits.')
    if (!/^[A-Z]{3}$/.test(currency) || !isSupportedCurrency(currency)) problems.push('Currency must be a supported three-letter ISO 4217 code.')
    if (!date) problems.push('Date is invalid; use YYYY-MM-DD or an ISO 8601 date-time.')
    if (transactionType !== 'INCOME' && transactionType !== 'EXPENSE') problems.push('Type must be INCOME or EXPENSE; imports cannot create unpaired transfers.')
    if (merchant && merchant.length > 160) problems.push('Merchant must be 160 characters or fewer.')
    if (description && description.length > 1000) problems.push('Description must be 1000 characters or fewer.')
    if (referenceNumber && referenceNumber.length > 120) problems.push('Reference number must be 120 characters or fewer.')
    if ([merchant, description, referenceNumber].some((value) => value?.includes('\0'))) problems.push('Text fields cannot contain null characters.')
    if (status !== 'PENDING' && status !== 'COMPLETED') problems.push('Status must be PENDING or COMPLETED.')
    if (problems.length) { errors.push({ row: row.row, code: 'INVALID_ROW', message: problems.join(' ') }); continue }
    let categoryId: string | null = null
    const categoryName = field('category')
    if (categoryName) {
      const key = `${transactionType}:${categoryName.toLowerCase()}`
      if (!categoryCache.has(key)) {
        const result = await database.query<{ id: string }>('SELECT id FROM categories WHERE organization_id = $1 AND lower(name) = lower($2) AND type = $3::category_type AND is_active = TRUE LIMIT 1', [organizationId, categoryName, transactionType])
        categoryCache.set(key, result.rows[0]?.id ?? null)
      }
      categoryId = categoryCache.get(key) ?? null
      if (!categoryId) { errors.push({ row: row.row, code: 'CATEGORY_NOT_FOUND', message: `No active ${transactionType.toLowerCase()} category named “${categoryName}” exists.` }); continue }
    }
    normalized.push({ row: row.row, amount: value, currency, transactionType: transactionType as NormalizedRow['transactionType'], transactionDate: date as string, merchant, description, categoryId, referenceNumber, status: status as NormalizedRow['status'] })
  }

  let successfulRows = 0
  let duplicateRows = 0
  const chunkSize = 200
  try {
    for (let offset = 0; offset < normalized.length; offset += chunkSize) {
      const chunk = normalized.slice(offset, offset + chunkSize)
      const client = await database.connect()
      try {
        await client.query('BEGIN')
        let chunkSuccesses = 0
        const account = await client.query<{ currency: string }>("SELECT currency FROM accounts WHERE organization_id = $1 AND id = $2 AND status = 'ACTIVE' FOR SHARE", [organizationId, accountId])
        if (!account.rows[0]) throw fail('INVALID_ACCOUNT', 'The selected account is no longer active.', 409)
        for (const item of chunk) {
          if (account.rows[0].currency.trim() !== item.currency) { errors.push({ row: item.row, code: 'CURRENCY_MISMATCH', message: `Currency ${item.currency} does not match the selected account.` }); continue }
          await client.query('SAVEPOINT transaction_import_row')
          try {
            const duplicate = await client.query(
              `SELECT 1 FROM transactions WHERE organization_id = $1 AND account_id = $2 AND status <> 'CANCELLED' AND (
                ($3::varchar IS NOT NULL AND reference_number = $3) OR
                ($4::varchar IS NOT NULL AND transaction_date = $5::timestamptz AND amount = $6::numeric AND currency = $7 AND lower(regexp_replace(btrim(merchant), '\\s+', ' ', 'g')) = lower(regexp_replace(btrim($4), '\\s+', ' ', 'g')))
              ) LIMIT 1`,
              [organizationId, accountId, item.referenceNumber, item.merchant, item.transactionDate, item.amount, item.currency],
            )
            if (duplicate.rows[0]) {
              duplicateRows += 1
              errors.push({ row: item.row, code: 'POSSIBLE_DUPLICATE', message: 'A matching reference or account/date/amount/currency/merchant record already exists; review it before importing again.' })
              await client.query('RELEASE SAVEPOINT transaction_import_row')
              continue
            }
            await client.query(
              `INSERT INTO transactions (organization_id, account_id, category_id, import_batch_id, amount, currency, transaction_type, merchant, description, transaction_date, source, status, reference_number, created_by)
               VALUES ($1,$2,$3,$4,$5::numeric,$6,$7::transaction_type,$8,$9,$10::timestamptz,'CSV'::transaction_source,$11::transaction_status,$12,$13)`,
              [organizationId, accountId, item.categoryId, batchId, item.amount, item.currency, item.transactionType, item.merchant, item.description, item.transactionDate, item.status, item.referenceNumber, userId],
            )
            chunkSuccesses += 1
            await client.query('RELEASE SAVEPOINT transaction_import_row')
          } catch {
            await client.query('ROLLBACK TO SAVEPOINT transaction_import_row')
            await client.query('RELEASE SAVEPOINT transaction_import_row')
            errors.push({ row: item.row, code: 'ROW_INSERT_FAILED', message: 'This row could not be saved. Check its account, category, currency, amount, and text fields, then retry it.' })
          }
        }
        await client.query('COMMIT')
        successfulRows += chunkSuccesses
      } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
    }
    const failedRows = errors.filter((error) => error.code !== 'POSSIBLE_DUPLICATE').length
    const status = failedRows + duplicateRows === 0 ? 'COMPLETED' : successfulRows === 0 ? 'FAILED' : 'COMPLETED_WITH_ERRORS'
    const result = await database.query(
      `UPDATE transaction_import_batches SET successful_rows = $1, failed_rows = $2, duplicate_rows = $3, status = $4::transaction_import_status, row_errors = $5::jsonb
       WHERE organization_id = $6 AND id = $7 RETURNING id, organization_id, account_id, file_name, total_rows, successful_rows, failed_rows, duplicate_rows, status, row_errors, created_by, created_at`,
      [successfulRows, failedRows, duplicateRows, status, JSON.stringify(errors), organizationId, batchId],
    )
    await database.query(
      'INSERT INTO audit_logs (organization_id, user_id, action, entity_type, entity_id, description, metadata) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [organizationId, userId, 'transaction.imported', 'transaction_import_batch', batchId, 'transaction.imported', JSON.stringify({ successfulRows, failedRows, duplicateRows })],
    )
    return result.rows[0]
  } catch (error) {
    await database.query("UPDATE transaction_import_batches SET status = 'FAILED', failed_rows = GREATEST(total_rows - successful_rows - duplicate_rows, 0), row_errors = $1::jsonb WHERE organization_id = $2 AND id = $3", [JSON.stringify([...errors, { row: 0, code: 'IMPORT_FAILED', message: 'Import processing stopped. Previously committed rows remain counted; review this batch before retrying.' }]), organizationId, batchId])
    throw error
  }
}
