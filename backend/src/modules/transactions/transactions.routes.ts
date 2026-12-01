import { Router, text } from 'express'
import type { RequestHandler } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams } from '../../middleware/validation.middleware.js'
import { cancelTransaction, createCategory, createTag, createTransaction, deactivateCategory, exportTransactions, getImportBatch, getRevisions, getTransaction, importTransactions, listCategories, listTags, listTransactions, transfer, updateCategory, updateTransaction } from './transactions.controller.js'
import { batchParamsSchema, batchQuerySchema, categoryListQuerySchema, categoryParamsSchema, createCategorySchema, createTagSchema, createTransactionSchema, exportQuerySchema, importQuerySchema, organizationQuerySchema, tagListQuerySchema, transactionListQuerySchema, transactionParamsSchema, transferSchema, updateCategorySchema, updateTransactionSchema } from './transactions.schemas.js'

function validateQuery<T extends z.ZodType>(schema: T) {
  return (request: Parameters<import('express').RequestHandler>[0], response: Parameters<import('express').RequestHandler>[1], next: Parameters<import('express').RequestHandler>[2]) => {
    const result = schema.safeParse(request.query)
    if (!result.success) {
      response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Query parameters are invalid.', details: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })) } })
      return
    }
    next()
  }
}
const router = Router()
router.use(requireAuth)
const csvBodyParser = text({ type: ['text/csv', 'application/csv'], limit: '5mb' })
const parseCsvBody: RequestHandler = (request, response, next) => {
  csvBodyParser(request, response, (error?: unknown) => {
    if (typeof error === 'object' && error !== null && 'type' in error && error.type === 'entity.too.large') {
      response.status(413).json({ success: false, error: { code: 'IMPORT_TOO_LARGE', message: 'CSV files must be 5 MiB or smaller.' } })
      return
    }
    next(error)
  })
}
router.get('/categories', validateQuery(categoryListQuerySchema), listCategories)
router.post('/categories', validateQuery(organizationQuerySchema), validateBody(createCategorySchema), createCategory)
router.patch('/categories/:id', validateQuery(organizationQuerySchema), validateParams(categoryParamsSchema), validateBody(updateCategorySchema), updateCategory)
router.delete('/categories/:id', validateQuery(organizationQuerySchema), validateParams(categoryParamsSchema), deactivateCategory)
router.get('/tags', validateQuery(tagListQuerySchema), listTags)
router.post('/tags', validateQuery(organizationQuerySchema), validateBody(createTagSchema), createTag)
router.get('/import/:batchId', validateQuery(batchQuerySchema), validateParams(batchParamsSchema), getImportBatch)
router.post('/import', validateQuery(importQuerySchema), parseCsvBody, importTransactions)
router.get('/export', validateQuery(exportQuerySchema), exportTransactions)
router.post('/transfers', validateQuery(organizationQuerySchema), validateBody(transferSchema), transfer)
router.get('/', validateQuery(transactionListQuerySchema), listTransactions)
router.post('/', validateQuery(organizationQuerySchema), validateBody(createTransactionSchema), createTransaction)
router.get('/:id/revisions', validateQuery(organizationQuerySchema), validateParams(transactionParamsSchema), getRevisions)
router.get('/:id', validateQuery(organizationQuerySchema), validateParams(transactionParamsSchema), getTransaction)
router.patch('/:id', validateQuery(organizationQuerySchema), validateParams(transactionParamsSchema), validateBody(updateTransactionSchema), updateTransaction)
router.delete('/:id', validateQuery(organizationQuerySchema), validateParams(transactionParamsSchema), cancelTransaction)

export { router as transactionsRouter }
