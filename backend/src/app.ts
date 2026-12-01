import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorMiddleware } from './middleware/error.middleware.js'
import { rateLimitMiddleware } from './middleware/rate-limit.middleware.js'
import { requestIdMiddleware } from './middleware/request-id.middleware.js'
import { apiRouter } from './routes/index.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }))
  app.use(express.json({ limit: '1mb' }))
  app.use(requestIdMiddleware)
  app.use('/api/v1', rateLimitMiddleware, apiRouter)
  app.use((_request, response) => {
    response.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found.' },
    })
  })
  app.use(errorMiddleware)

  return app
}
