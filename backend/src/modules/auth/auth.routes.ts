import { Router } from 'express'
import { validateBody } from '../../middleware/validation.middleware.js'
import { authRateLimitMiddleware } from '../../middleware/auth-rate-limit.middleware.js'
import {
  forgotPasswordController, loginController, logoutController, refreshController,
  resetPasswordController, signupController,
} from './auth.controller.js'
import { forgotPasswordSchema, loginSchema, resetPasswordSchema, signupSchema } from './auth.schemas.js'

export const authRouter = Router()

authRouter.post('/signup', authRateLimitMiddleware, validateBody(signupSchema), signupController)
authRouter.post('/login', authRateLimitMiddleware, validateBody(loginSchema), loginController)
authRouter.post('/refresh', authRateLimitMiddleware, refreshController)
authRouter.post('/logout', authRateLimitMiddleware, logoutController)
authRouter.post('/forgot-password', authRateLimitMiddleware, validateBody(forgotPasswordSchema), forgotPasswordController)
authRouter.post('/reset-password', authRateLimitMiddleware, validateBody(resetPasswordSchema), resetPasswordController)
