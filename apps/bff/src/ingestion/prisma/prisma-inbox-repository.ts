import { Inject, Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { InboxRecord, InboxRepository } from '../inbox-repository';

/** ops.webhook_inbox con Prisma. El único (source, external_id) evita procesar dos veces un evento. */
@Injectable()
export class PrismaInboxRepository implements InboxRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async findOrCreate(source: 'sports', externalId: string, eventType: string, payload: unknown): Promise<InboxRecord> {
    const r = await this.prisma.webhook_inbox.upsert({
      where: { source_external_id: { source, external_id: externalId } },
      create: { source, external_id: externalId, event_type: eventType, payload: payload as Prisma.InputJsonValue },
      update: {},
      select: { id: true, status: true, attempts: true },
    });
    return r;
  }

  async markProcessing(id: string): Promise<number> {
    const r = await this.prisma.webhook_inbox.update({
      where: { id },
      data: { status: 'processing', attempts: { increment: 1 } },
      select: { attempts: true },
    });
    return r.attempts;
  }

  async markProcessed(id: string): Promise<void> {
    await this.prisma.webhook_inbox.update({ where: { id }, data: { status: 'processed', processed_at: new Date(), error: null } });
  }

  async markFailed(id: string, error: string): Promise<void> {
    await this.prisma.webhook_inbox.update({ where: { id }, data: { status: 'failed', error: error.slice(0, 2000) } });
  }
}
