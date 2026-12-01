import type { RequestHandler } from 'express'
import { env } from '../../config/env.js'
import { AuthError, login, logout, refresh, requestPasswordReset, resetPassword, signup } from './auth.service.js'
import type { AuthTokens } from './auth.service.js'

const refreshCookieName = 'finsight_refresh'
const refreshCookiePath = '/api/v1/auth'
const refreshCookieMaxAgeMs = 30 * 24 * 60 * 60 * 1000

function readRefreshCookie(cookieHeader: string | undefined): string {
  const cookie = cookieHeader?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${refreshCookieName}=`))
  return cookie?.slice(refreshCookieName.length + 1) ?? ''
}

function setRefreshCookie(response: Parameters<RequestHandler>[1], token: string): void {
  response.cookie(refreshCookieName, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: refreshCookiePath,
    maxAge: refreshCookieMaxAgeMs,
  })
}

function sendAuthTokens(response: Parameters<RequestHandler>[1], tokens: AuthTokens): Omit<AuthTokens, 'refreshToken'> {
  setRefreshCookie(response, tokens.refreshToken)
  const { refreshToken: _refreshToken, ...safeTokens } = tokens
  return safeTokens
}

function sendError(error: unknown, response: Parameters<RequestHandler>[1]): void {
  if (error instanceof AuthError) {
    response.status(error.status).json({
      success: false,
      error: { code: error.code, message: error.message },
    })
    return
  }
  throw error
}

export const signupController: RequestHandler = async (request, response, next) => {
  try {
    const result = await signup(request.body)
    const tokens = sendAuthTokens(response, result.tokens)
    response.status(201).json({ success: true, data: { user: result.user, tokens } })
  } catch (error) {
    try { sendError(error, response) } catch { next(error) }
  }
}

export const loginController: RequestHandler = async (request, response, next) => {
  try {
    const result = await login(request.body.email, request.body.password)
    const tokens = sendAuthTokens(response, result.tokens)
    response.json({ success: true, data: { user: result.user, tokens } })
  } catch (error) {
    try { sendError(error, response) } catch { next(error) }
  }
}

export const refreshController: RequestHandler = async (request, response, next) => {
  try {
    const tokens = await refresh(readRefreshCookie(request.headers.cookie))
    response.json({ success: true, data: { tokens: sendAuthTokens(response, tokens) } })
  } catch (error) {
    try { sendError(error, response) } catch { next(error) }
  }
}

export const logoutController: RequestHandler = async (request, response, next) => {
  try {
    await logout(readRefreshCookie(request.headers.cookie))
    response.clearCookie(refreshCookieName, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: refreshCookiePath,
    })
    response.status(204).end()
  } catch (error) { next(error) }
}

export const forgotPasswordController: RequestHandler = async (request, response, next) => {
  try {
    const resetToken = await requestPasswordReset(request.body.email)
    response.status(202).json({
      success: true,
      data: {
        message: 'If an active account exists for that email, password reset instructions will be sent.',
        ...(env.NODE_ENV !== 'production' && env.AUTH_EXPOSE_RESET_TOKEN && resetToken
          ? { resetToken }
          : {}),
      },
    })
  } catch (error) { next(error) }
}

export const resetPasswordController: RequestHandler = async (request, response, next) => {
  try {
    await resetPassword(request.body.token, request.body.password)
    response.json({ success: true, data: { message: 'Password updated. Please sign in again.' } })
  } catch (error) {
    try { sendError(error, response) } catch { next(error) }
  }
}
