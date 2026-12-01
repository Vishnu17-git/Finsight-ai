import { Router } from 'express'
import { env } from '../config/env.js'
import { dashboardRouter } from '../modules/dashboard/dashboard.routes.js'
import { authRouter } from '../modules/auth/auth.routes.js'
import { organizationRouter } from '../modules/organizations/organization.routes.js'
import { accountsRouter } from '../modules/accounts/accounts.routes.js'
import { transactionsRouter } from '../modules/transactions/transactions.routes.js'

export const apiRouter = Router()

apiRouter.get('/health', (_request, response) => {
  response.json({
    success: true,
    data: { status: 'ok', service: 'finsight-api', environment: env.NODE_ENV },
  })
})

apiRouter.use('/dashboard', dashboardRouter)
apiRouter.use('/auth', authRouter)
apiRouter.use('/organizations', organizationRouter)
apiRouter.use('/accounts', accountsRouter)
apiRouter.use('/transactions', transactionsRouter)
