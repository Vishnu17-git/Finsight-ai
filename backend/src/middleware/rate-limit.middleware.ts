import type { RequestHandler } from 'express'

const windowMs = 15 * 60 * 1000
const maximumRequests = 100
const requests = new Map<string, { count: number; resetAt: number }>()
const cleanupTimer = setInterval(() => {
  const now = Date.now()
  for (const [key, bucket] of requests) {
    if (bucket.resetAt <= now) requests.delete(key)
  }
}, windowMs)
cleanupTimer.unref()

export const rateLimitMiddleware: RequestHandler = (request, response, next) => {
  const key = request.ip ?? 'unknown'
  const now = Date.now()
  const current = requests.get(key)
  const bucket = !current || current.resetAt <= now
    ? { count: 0, resetAt: now + windowMs }
    : current

  bucket.count += 1
  requests.set(key, bucket)
  response.setHeader('RateLimit-Limit', maximumRequests)
  response.setHeader('RateLimit-Remaining', Math.max(0, maximumRequests - bucket.count))

  if (bucket.count > maximumRequests) {
    response.status(429).json({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again shortly.' },
    })
    return
  }

  next()
}
