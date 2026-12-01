import { createApp } from './app.js'
import { env } from './config/env.js'

const app = createApp()

app.listen(env.BACKEND_PORT, () => {
  process.stdout.write(`FinSight API listening on ${env.BACKEND_URL}\n`)
})
