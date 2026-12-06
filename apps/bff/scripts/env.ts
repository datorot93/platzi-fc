import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/** Carga apps/bff/.env si existe (los scripts se ejecutan con tsx, fuera de Nest). */
export function loadDotEnv(): void {
  const path = resolve(__dirname, '../.env');
  if (existsSync(path)) process.loadEnvFile(path);
}
