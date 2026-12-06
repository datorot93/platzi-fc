import { Inject, Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { PROCESSING_LEASE_MS, type InboxRecord, type InboxRepository } from '../inbox-repository';

/** ops.webhook_inbox con Prisma. El único (source, external_id) evita procesar dos veces un evento. */
@Injectable()
export class PrismaInboxRepository implements InboxRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async findOrCreate(source: 'sports', externalId: string, eventType: string, payload: unknown): Promise<InboxRecord> {
    const where = { source_external_id: { source, external_id: externalId } };
    const select = { id: true, status: true, attempts: true } as const;
    try {
      return await this.prisma.webhook_inbox.upsert({
        where,
        create: { source, external_id: externalId, event_type: eventType, payload: payload as Prisma.InputJsonValue },
        update: {},
        select,
      });
    } catch (error) {
      // Dos primeras entregas a la vez: la otra creó la fila entre la búsqueda y el insert (P2002).
      if ((error as { code?: string }).code !== 'P2002') throw error;
      return this.prisma.webhook_inbox.findUniqueOrThrow({ where, select });
    }
  }

  async claim(id: string, maxAttempts: number): Promise<boolean> {
    // Un único UPDATE condicional: Postgres serializa las entregas concurrentes sobre la fila.
    // updated_at lo mantiene el trigger ops.set_updated_at.
    const { count } = await this.prisma.webhook_inbox.updateMany({
      where: {
        id,
        attempts: { lt: maxAttempts },
        OR: [
          { status: { in: ['pending', 'failed'] } },
          { status: 'processing', updated_at: { lt: new Date(Date.now() - PROCESSING_LEASE_MS) } },
        ],
      },
      data: { status: 'processing', attempts: { increment: 1 } },
    });
    return count === 1;
  }

  async markProcessed(id: string): Promise<void> {
    await this.prisma.webhook_inbox.update({ where: { id }, data: { status: 'processed', processed_at: new Date(), error: null } });
  }

  async markFailed(id: string, error: string): Promise<void> {
    await this.prisma.webhook_inbox.update({ where: { id }, data: { status: 'failed', error: error.slice(0, 2000) } });
  }
}
