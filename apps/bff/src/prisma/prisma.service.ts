import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';
import { loadEnv } from '../config/env';

/**
 * Cliente Prisma sobre Supavisor (modo transacción, puerto 6543).
 * Prisma es solo cliente: el esquema lo definen las migraciones SQL de supabase/migrations.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const { databaseUrl } = loadEnv();
    if (!databaseUrl) throw new Error('DATABASE_URL is required');
    super({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
