import { afterEach, describe, expect, it, vi } from 'vitest';
import { FixtureSportsProvider, SEASON_DUMP_PATH } from '../sports-provider/fixture-sports-provider';
import type { ProviderEvent } from '../sports-provider/sports-provider';
import type { SquadPayload } from '../sports-provider/sports-provider';
import { InMemoryInboxRepository } from './in-memory/in-memory-inbox-repository';
import { InMemorySportsWriter } from './in-memory/in-memory-sports-writer';
import { InboxService } from './inbox.service';
import { PROCESSING_LEASE_MS } from './inbox-repository';
import { tagsFor, type Revalidator } from './revalidation';
import type { SportsWriter } from './sports-writer';

class SpyRevalidator implements Revalidator {
  calls: string[][] = [];
  async revalidate(tags: string[]): Promise<void> {
    this.calls.push(tags);
  }
}

async function allEvents(): Promise<ProviderEvent[]> {
  const out: ProviderEvent[] = [];
  for await (const e of new FixtureSportsProvider(SEASON_DUMP_PATH).events()) out.push(e);
  return out;
}

function setup(writer: SportsWriter = new InMemorySportsWriter()) {
  const inbox = new InMemoryInboxRepository();
  const revalidator = new SpyRevalidator();
  return { inbox, revalidator, writer, service: new InboxService(inbox, writer, revalidator) };
}

afterEach(() => vi.useRealTimers());

describe('InboxService', async () => {
  const events = await allEvents();
  const competition = events.find((e) => e.type === 'competition.upserted')!;
  const team = events.find((e) => e.type === 'team.upserted')!;
  const squad = events.find((e) => e.type === 'squad.upserted' && (e.payload as SquadPayload).team_id === 'team-01')!;
  const players = events.filter((e) => e.type === 'player.upserted');

  it('procesa un evento nuevo y revalida sus tags', async () => {
    const { service, revalidator } = setup();
    expect(await service.ingest(competition)).toBe('processed');
    expect(await service.ingest(team)).toBe('processed');
    expect(revalidator.calls.at(-1)).toEqual(tagsFor('team.upserted'));
  });

  it('ignora el reenvío de un evento ya procesado sin llamar al writer', async () => {
    const writer = new InMemorySportsWriter();
    const { service } = setup(writer);
    await service.ingest(competition);
    await service.ingest(team);
    const before = writer.counts();
    expect(await service.ingest(team)).toBe('skipped');
    expect(writer.writes).toBe(2);
    expect(writer.counts()).toEqual(before);
  });

  it('reprocesa un evento que falló por una dependencia que aún no existía', async () => {
    const { service, inbox } = setup();
    await service.ingest(competition);
    for (const p of players) await service.ingest(p);
    expect(await service.ingest(squad)).toBe('failed');
    expect(inbox.get(squad.externalId)).toMatchObject({ status: 'failed', attempts: 1 });
    expect(inbox.get(squad.externalId)?.error).toMatch(/team-01/);
    await service.ingest(team);
    expect(await service.ingest(squad)).toBe('processed');
    expect(inbox.get(squad.externalId)).toMatchObject({ status: 'processed', attempts: 2 });
  });

  it('dos entregas simultáneas del mismo evento lo aplican una sola vez', async () => {
    const writer = new InMemorySportsWriter();
    const { service } = setup(writer);
    await service.ingest(competition);
    const results = await Promise.all([service.ingest(team), service.ingest(team)]);
    // La segunda no se da por buena: responde in_progress para que el emisor reintente.
    expect(results.sort()).toEqual(['in_progress', 'processed']);
    expect(writer.writes).toBe(2);
  });

  it('recupera un evento que quedó en processing porque el proceso se cayó', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { service, inbox } = setup();
    await service.ingest(competition);
    // Simula la caída: el evento queda reservado y nadie lo marca como procesado ni fallido.
    const record = await inbox.findOrCreate('sports', team.externalId);
    expect(await inbox.claim(record.id, 5)).toBe(true);
    // El reintento del proveedor no recibe un éxito mientras el evento sigue reservado…
    expect(await service.ingest(team)).toBe('in_progress');
    // …y cuando la reserva caduca, el siguiente reintento lo procesa.
    vi.setSystemTime(Date.now() + PROCESSING_LEASE_MS + 1);
    expect(await service.ingest(team)).toBe('processed');
    expect(inbox.get(team.externalId)).toMatchObject({ status: 'processed', attempts: 2 });
  });

  it('deja de intentarlo tras 5 fallos', async () => {
    let calls = 0;
    const failing = new InMemorySportsWriter();
    failing.upsertTeam = async () => {
      calls++;
      throw new Error('boom');
    };
    const { service } = setup(failing);
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await service.ingest(team));
    expect(results).toEqual(['failed', 'failed', 'failed', 'failed', 'failed', 'exhausted']);
    expect(calls).toBe(5);
  });

  it('es idempotente: ingerir la temporada dos veces no cambia nada', async () => {
    const writer = new InMemorySportsWriter();
    const { service } = setup(writer);
    const first: string[] = [];
    for (const e of events) first.push(await service.ingest(e));
    expect(first.every((r) => r === 'processed')).toBe(true);
    const counts = writer.counts();
    expect(counts.matches).toBe(380);
    const second: string[] = [];
    for (const e of events) second.push(await service.ingest(e));
    expect(new Set(second)).toEqual(new Set(['skipped']));
    expect(writer.counts()).toEqual(counts);
  });
});
