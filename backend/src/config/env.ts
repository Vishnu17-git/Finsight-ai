import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { config as loadDotEnv } from 'dotenv'
import { z } from 'zod'

const envFile = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '..', '.env')].find(existsSync)

if (envFile) {
  loadDotEnv({ path: envFile })
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FRONTEND_URL: z.string().url(),
  BACKEND_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  BACKEND_URL: z.string().url(),
  AI_SERVICE_URL: z.string().url(),
  AI_SERVICE_TOKEN: z.string().min(24),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  AUTH_EXPOSE_RESET_TOKEN: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
})

export const env = envSchema.parse(process.env)
