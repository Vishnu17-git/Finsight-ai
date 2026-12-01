import type { RequestHandler } from 'express'
import type { z } from 'zod'

export function validateBody<TSchema extends z.ZodType>(schema: TSchema): RequestHandler {
  return (request, response, next) => {
    const result = schema.safeParse(request.body)

    if (!result.success) {
      response.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request body is invalid.',
          details: result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
      })
      return
    }

    request.body = result.data
    next()
  }
}

export function validateParams<TSchema extends z.ZodType>(schema: TSchema): RequestHandler {
  return (request, response, next) => {
    const result = schema.safeParse(request.params)
    if (!result.success) {
      response.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Request parameters are invalid.', details: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })) },
      })
      return
    }
    next()
  }
}
