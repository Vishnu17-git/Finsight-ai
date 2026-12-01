import { env } from './env.js'
import pg from 'pg'

export const databaseUrl = env.DATABASE_URL
export const database = new pg.Pool({ connectionString: databaseUrl })

database.on('error', (error) => {
  process.stderr.write(`Unexpected PostgreSQL pool error: ${error.message}\n`)
})
