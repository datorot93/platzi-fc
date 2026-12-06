import { Inject, Injectable } from '@nestjs/common';
import type { ProviderEvent } from '../sports-provider/sports-provider';
import { toDomain } from '../sports-provider/sportmonks.mapper';
import type { DomainCommand } from './domain';
import { INBOX_REPOSITORY, type InboxRepository } from './inbox-repository';
import { REVALIDATOR, tagsFor, type Revalidator } from './revalidation';
import { SPORTS_WRITER, type SportsWriter } from './sports-writer';

export type IngestResult = 'processed' | 'skipped' | 'in_progress' | 'failed' | 'exhausted';
export const MAX_ATTEMPTS = 5;

/**
 * Ingesta idempotente (plan-cc A.5.1): registra el evento en ops.webhook_inbox y lo aplica una sola vez.
 * Hoy procesa en línea; con SQS, este servicio pasará a ser el consumidor de la cola.
 */
@Injectable()
export class InboxService {
  constructor(
    @Inject(INBOX_REPOSITORY) private readonly inbox: InboxRepository,
    @Inject(SPORTS_WRITER) private readonly writer: SportsWriter,
    @Inject(REVALIDATOR) private readonly revalidator: Revalidator,
  ) {}

  async ingest(event: ProviderEvent): Promise<IngestResult> {
    const record = await this.inbox.findOrCreate('sports', event.externalId, event.type, event.payload);
    if (record.status === 'processed') return 'skipped';
    if (record.attempts >= MAX_ATTEMPTS) return 'exhausted';
    // Otra entrega lo tiene reservado (en curso, o abandonado y aún dentro de PROCESSING_LEASE_MS):
    // no se aplica dos veces, pero tampoco se da por hecho; el emisor debe reintentar.
    if (!(await this.inbox.claim(record.id, MAX_ATTEMPTS))) return 'in_progress';
    try {
      await this.apply(toDomain(event));
      await this.inbox.markProcessed(record.id);
    } catch (error) {
      await this.inbox.markFailed(record.id, error instanceof Error ? error.message : String(error));
      return 'failed';
    }
    await this.revalidator.revalidate(tagsFor(event.type));
    return 'processed';
  }

  private async apply(cmd: DomainCommand): Promise<void> {
    switch (cmd.kind) {
      case 'competitionSeason':
        return this.writer.upsertCompetitionSeason(cmd.input);
      case 'team':
        return this.writer.upsertTeam(cmd.input);
      case 'player':
        return this.writer.upsertPlayer(cmd.input);
      case 'squad':
        return this.writer.upsertSquad(cmd.input);
      case 'staff':
        return this.writer.upsertStaff(cmd.input);
      case 'injury':
        return this.writer.upsertInjury(cmd.input);
      case 'match':
        return this.writer.upsertMatch(cmd.input);
      case 'matchResult':
        await this.writer.replaceMatchResult(cmd.input);
    }
  }
}
