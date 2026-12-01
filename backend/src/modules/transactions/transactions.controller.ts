import type { RequestHandler } from 'express'
import * as service from './transactions.service.js'
import { exportQuerySchema, transactionListQuerySchema, categoryListQuerySchema, importQuerySchema } from './transactions.schemas.js'
import { streamCsv } from './export/transactions-export.js'

const userId = (response: Parameters<RequestHandler>[1]) => (response.locals.user as { sub: string }).sub
const param = (request: Parameters<RequestHandler>[0], key: string) => typeof request.params[key] === 'string' ? request.params[key] as string : ''
const orgId = (request: Parameters<RequestHandler>[0]) => String(request.query.organizationId ?? '')

export const listTransactions: RequestHandler = async (request, response, next) => {
  try { const query = transactionListQuerySchema.parse(request.query); response.json({ success: true, data: await service.listTransactions(query.organizationId, userId(response), query) }) } catch (error) { next(error) }
}
export const getTransaction: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.getTransaction(orgId(request), param(request, 'id'), userId(response)) }) } catch (error) { next(error) }
}
export const createTransaction: RequestHandler = async (request, response, next) => {
  try { response.status(201).json({ success: true, data: await service.createTransaction(orgId(request), userId(response), request.body) }) } catch (error) { next(error) }
}
export const updateTransaction: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.updateTransaction(orgId(request), param(request, 'id'), userId(response), request.body) }) } catch (error) { next(error) }
}
export const cancelTransaction: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.cancelTransaction(orgId(request), param(request, 'id'), userId(response)) }) } catch (error) { next(error) }
}
export const transfer: RequestHandler = async (request, response, next) => {
  try { response.status(201).json({ success: true, data: await service.transfer(orgId(request), userId(response), request.body) }) } catch (error) { next(error) }
}
export const listCategories: RequestHandler = async (request, response, next) => {
  try { const query = categoryListQuerySchema.parse(request.query); response.json({ success: true, data: await service.categories(query.organizationId, userId(response), query.type, query.includeInactive === 'true') }) } catch (error) { next(error) }
}
export const createCategory: RequestHandler = async (request, response, next) => {
  try { response.status(201).json({ success: true, data: await service.createCategory(orgId(request), userId(response), request.body) }) } catch (error) { next(error) }
}
export const updateCategory: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.updateCategory(orgId(request), param(request, 'id'), userId(response), request.body) }) } catch (error) { next(error) }
}
export const deactivateCategory: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.deactivateCategory(orgId(request), param(request, 'id'), userId(response)) }) } catch (error) { next(error) }
}
export const listTags: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.tags(orgId(request), userId(response)) }) } catch (error) { next(error) }
}
export const createTag: RequestHandler = async (request, response, next) => {
  try { response.status(201).json({ success: true, data: await service.createTag(orgId(request), userId(response), request.body.name) }) } catch (error) { next(error) }
}
export const importTransactions: RequestHandler = async (request, response, next) => {
  try {
    const query = importQuerySchema.parse(request.query)
    if (typeof request.body !== 'string') { response.status(415).json({ success: false, error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Upload a CSV file using Content-Type: text/csv.' } }); return }
    response.status(201).json({ success: true, data: await service.importTransactions(query.organizationId, userId(response), query.accountId, query.fileName, request.body) })
  } catch (error) { next(error) }
}
export const getImportBatch: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.importBatch(orgId(request), param(request, 'batchId'), userId(response)) }) } catch (error) { next(error) }
}
export const getRevisions: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.revisions(orgId(request), param(request, 'id'), userId(response)) }) } catch (error) { next(error) }
}
export const exportTransactions: RequestHandler = async (request, response, next) => {
  try {
    const query = exportQuerySchema.parse(request.query)
    await service.exportTransactions(query.organizationId, userId(response), query)
    await streamCsv(query.organizationId, query, response)
  } catch (error) { if (response.headersSent) response.destroy(error as Error); else next(error) }
}
