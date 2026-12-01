import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams } from '../../middleware/validation.middleware.js'
import { createAccount, deactivateAccount, getAccount, getBalanceHistory, getCurrentBalance, listAccounts, recordBalance, updateAccount } from './accounts.controller.js'
import { accountListQuerySchema, accountParamsSchema, createAccountSchema, createBalanceSchema, historyQuerySchema, organizationQuerySchema, updateAccountSchema } from './accounts.schemas.js'

const router = Router()
router.use(requireAuth)
router.get('/', validateQuery(accountListQuerySchema), listAccounts)
router.post('/', validateQuery(organizationQuerySchema), validateBody(createAccountSchema), createAccount)
router.get('/:id', validateQuery(organizationQuerySchema), validateParams(accountParamsSchema), getAccount)
router.patch('/:id', validateQuery(organizationQuerySchema), validateParams(accountParamsSchema), validateBody(updateAccountSchema), updateAccount)
router.delete('/:id', validateQuery(organizationQuerySchema), validateParams(accountParamsSchema), deactivateAccount)
router.get('/:id/balance', validateQuery(organizationQuerySchema), validateParams(accountParamsSchema), getCurrentBalance)
router.post('/:id/balance', validateQuery(organizationQuerySchema), validateParams(accountParamsSchema), validateBody(createBalanceSchema), recordBalance)
router.get('/:id/history', validateQuery(historyQuerySchema), validateParams(accountParamsSchema), getBalanceHistory)
function validateQuery<T extends z.ZodType>(schema: T) {
  return (request: Parameters<import('express').RequestHandler>[0], response: Parameters<import('express').RequestHandler>[1], next: Parameters<import('express').RequestHandler>[2]) => {
    const parsed = schema.safeParse(request.query)
    if (!parsed.success) {
      response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Query parameters are invalid.', details: parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })) } })
      return
    }
    next()
  }
}

export { router as accountsRouter }
