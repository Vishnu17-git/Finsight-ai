import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { getOverview } from './dashboard.controller.js'

export const dashboardRouter = Router()

dashboardRouter.get('/overview', requireAuth, getOverview)
