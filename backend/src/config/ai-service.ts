import { env } from './env.js'

export const aiServiceConfig = {
  baseUrl: env.AI_SERVICE_URL,
  token: env.AI_SERVICE_TOKEN,
}
