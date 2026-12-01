import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config as loadDotEnv } from 'dotenv';
import { defineConfig, env } from 'prisma/config';
const envFile = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '..', '.env')].find(existsSync);
if (envFile)
    loadDotEnv({ path: envFile });
export default defineConfig({
    schema: 'prisma/schema.prisma',
    migrations: { path: 'prisma/migrations' },
    datasource: { url: env('DATABASE_URL') },
});
