import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) process.loadEnvFile('.env');

/**
 * La CLI (db pull) usa DIRECT_URL: el pooler en modo sesión (5432). En modo transacción (6543) la introspección se cuelga.
 * La URL es opcional: `prisma generate` debe funcionar en la CI sin credenciales.
 */
const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
export default defineConfig({
  schema: 'prisma/schema.prisma',
  ...(url ? { datasource: { url } } : {}),
});
