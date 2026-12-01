import type { RequestHandler } from 'express'
import * as service from './accounts.service.js'
import { accountListQuerySchema, historyQuerySchema } from './accounts.schemas.js'

const userId = (response: Parameters<RequestHandler>[1]) => (response.locals.user as { sub: string }).sub
const param = (request: Parameters<RequestHandler>[0], key: string) => {
  const value = request.params[key]
  return typeof value === 'string' ? value : ''
}
const organizationId = (request: Parameters<RequestHandler>[0]) => String(request.query.organizationId ?? '')

export const listAccounts: RequestHandler = async (request, response, next) => {
  try {
    const query = accountListQuerySchema.parse(request.query)
    response.json({ success: true, data: await service.list(query.organizationId, userId(response), query) })
  } catch (error) { next(error) }
}
export const createAccount: RequestHandler = async (request, response, next) => {
  try { response.status(201).json({ success: true, data: await service.create(organizationId(request), userId(response), request.body) }) } catch (error) { next(error) }
}
export const getAccount: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.get(organizationId(request), param(request, 'id'), userId(response)) }) } catch (error) { next(error) }
}
export const updateAccount: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.update(organizationId(request), param(request, 'id'), userId(response), request.body) }) } catch (error) { next(error) }
}
export const deactivateAccount: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.deactivate(organizationId(request), param(request, 'id'), userId(response)) }) } catch (error) { next(error) }
}
export const getCurrentBalance: RequestHandler = async (request, response, next) => {
  try { response.json({ success: true, data: await service.currentBalance(organizationId(request), param(request, 'id'), userId(response)) }) } catch (error) { next(error) }
}
export const getBalanceHistory: RequestHandler = async (request, response, next) => {
  try {
    const query = historyQuerySchema.parse(request.query)
    response.json({ success: true, data: await service.history(query.organizationId, param(request, 'id'), userId(response), query.page, query.pageSize) })
  } catch (error) { next(error) }
}
export const recordBalance: RequestHandler = async (request, response, next) => {
  try { response.status(201).json({ success: true, data: await service.recordBalance(organizationId(request), param(request, 'id'), userId(response), request.body) }) } catch (error) { next(error) }
}

