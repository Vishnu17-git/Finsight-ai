import type { Response } from 'express'
import * as repository from '../transactions.repository.js'
import type { TransactionFilters } from '../transactions.types.js'
import { encodeCsvRow } from './csv-encoding.js'

function waitForDrain(response: Response) {
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => { response.off('drain', onDrain); response.off('close', onClose); response.off('error', onError) }
    const onDrain = () => { cleanup(); resolve() }
    const onClose = () => { cleanup(); resolve() }
    const onError = (error: Error) => { cleanup(); reject(error) }
    response.once('drain', onDrain); response.once('close', onClose); response.once('error', onError)
  })
}

export async function streamCsv(organizationId: string, filters: Partial<TransactionFilters>, response: Response) {
  response.status(200)
  response.setHeader('Content-Type', 'text/csv; charset=utf-8')
  response.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"')
  response.setHeader('Cache-Control', 'no-store')
  response.write('\uFEFFDate,Merchant,Description,Account,Category,Type,Direction,Amount,Currency,Status,Reference,Source\r\n')
  const batchSize = 500
  for (let offset = 0; ; offset += batchSize) {
    const rows = await repository.listExportPage(organizationId, filters, offset, batchSize)
    for (const row of rows) {
      if (response.destroyed) return
      const fields = [row.transaction_date, row.merchant, row.description, row.account_name, row.category_name, row.transaction_type, row.transfer_direction, row.amount, row.currency, row.status, row.reference_number, row.source]
      const csv = encodeCsvRow(fields, [7])
      if (!response.write(csv)) await waitForDrain(response)
    }
    if (rows.length < batchSize) break
  }
  response.end()
}
