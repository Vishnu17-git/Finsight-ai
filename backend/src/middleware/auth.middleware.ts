import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export const requireAuth: RequestHandler = (request, response, next) => {
  const authorization = request.header('authorization')
  const parts = authorization?.split(' ') ?? []
  const [scheme, token] = parts

  if (parts.length !== 2 || scheme !== 'Bearer' || !token) {
    response.status(401).json({
      success: false,
      error: { code: 'UNAUTHENTICATED', message: 'Authentication is required.' },
    })
    return
  }

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: 'finsight-api',
      audience: 'finsight-client',
      algorithms: ['HS256'],
    })
    if (typeof payload === 'string' || payload.type !== 'access' || typeof payload.sub !== 'string') {
      throw new Error('Invalid access token claims.')
    }
    response.locals.user = payload
    next()
  } catch {
    response.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'The access token is invalid or expired.' },
    })
  }
}
