import { describe, expect, it } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service';
import { FixtureSportsProvider } from '../../sports-provider/fixture-sports-provider';
import { InboxService } from '../inbox.service';
import type { Revalidator } from '../revalidation';
import { PrismaInboxRepository } from './prisma-inbox-repository';
import { PrismaSportsWriter } from './prisma-sports-writer';

/**
 * Integración contra la base real. Solo se ejecuta con DATABASE_URL y WEBHOOK_SECRET exportadas:
 *   node --env-file=.env node_modules/vitest/vitest.mjs run src/ingestion/prisma
 */
const noop: Revalidator = { revalidate: async () => undefined };

describe.skipIf(!process.env.DATABASE_URL)('PrismaSportsWriter (integración)', () => {
  it('ingerir la temporada dos veces no cambia el número de filas', async () => {
    const prisma = new PrismaService();
    const service = new InboxService(new PrismaInboxRepository(prisma), new PrismaSportsWriter(prisma), noop);
    const counts = async () => ({
      players: await prisma.players.count(),
      matches: await prisma.matches.count(),
      events: await prisma.match_events.count(),
      lineups: await prisma.lineups.count(),
      standings: await prisma.standings.count(),
    });
    const ingestAll = async () => {
      for await (const e of new FixtureSportsProvider().events()) await service.ingest(e);
    };
    await ingestAll();
    const first = await counts();
    await ingestAll();
    expect(await counts()).toEqual(first);
    expect(first.standings).toBe(20);
    expect(first.matches).toBe(380);
    await prisma.$disconnect();
  }, 1_800_000);
});
