import type { ErrorRequestHandler } from 'express'

export const errorMiddleware: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  const requestId = response.locals.requestId
  const message = error instanceof Error ? error.message : 'Unexpected server error.'

  if (typeof error === 'object' && error !== null && 'code' in error && 'status' in error
    && typeof error.code === 'string' && typeof error.status === 'number') {
    response.status(error.status).json({ success: false, error: { code: error.code, message, ...(typeof requestId === 'string' ? { requestId } : {}) } })
    return
  }

  const status = typeof error === 'object' && error !== null && 'status' in error
    && typeof error.status === 'number' ? error.status : 500
  response.status(status).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? message : 'An unexpected error occurred.',
      ...(typeof requestId === 'string' ? { requestId } : {}),
    },
  })
}
