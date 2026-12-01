import { env } from './env.js'

// Centralized connection setting; Redis is not connected until a feature needs it.
export const redisUrl = env.REDIS_URL
