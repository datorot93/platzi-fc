export interface Env {
  databaseUrl?: string;
  port: number;
  webhookSecret: string;
  webUrl?: string;
  revalidateSecret?: string;
}

/** Lee y valida la configuración del BFF a partir de variables de entorno. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const webhookSecret = source.WEBHOOK_SECRET;
  if (!webhookSecret) throw new Error('WEBHOOK_SECRET is required');
  return {
    databaseUrl: source.DATABASE_URL || undefined,
    port: source.PORT ? Number(source.PORT) : 4000,
    webhookSecret,
    webUrl: source.WEB_URL || undefined,
    revalidateSecret: source.REVALIDATE_SECRET || undefined,
  };
}
