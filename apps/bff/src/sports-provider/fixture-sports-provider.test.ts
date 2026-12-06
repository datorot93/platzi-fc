import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FixtureSportsProvider, SEASON_DUMP_PATH } from './fixture-sports-provider';
import type { ProviderEvent } from './sports-provider';
import { loadDump } from './fixture-sports-provider';

async function collect(): Promise<ProviderEvent[]> {
  const out: ProviderEvent[] = [];
  for await (const e of new FixtureSportsProvider(SEASON_DUMP_PATH).events()) out.push(e);
  return out;
}

describe('FixtureSportsProvider', () => {
  it('emite los eventos en orden de dependencias', async () => {
    const events = await collect();
    expect(events[0]!.type).toBe('competition.upserted');
    const lastTeam = events.map((e) => e.type).lastIndexOf('team.upserted');
    const firstPlayer = events.findIndex((e) => e.type === 'player.upserted');
    expect(firstPlayer).toBeGreaterThan(lastTeam);
    const lastSchedule = events.map((e) => e.type).lastIndexOf('match.upserted');
    const firstResult = events.findIndex((e) => e.type === 'match.finished');
    expect(firstResult).toBeGreaterThan(lastSchedule);
  });

  it('emite 380 partidos programados y un resultado por partido terminado', async () => {
    const events = await collect();
    const dump = loadDump(resolve(SEASON_DUMP_PATH));
    expect(events.filter((e) => e.type === 'match.upserted')).toHaveLength(380);
    expect(events.filter((e) => e.type === 'match.finished')).toHaveLength(dump.fixtures.filter((f) => f.state === 'FT').length);
  });

  it('usa externalId únicos con versión', async () => {
    const events = await collect();
    expect(new Set(events.map((e) => e.externalId)).size).toBe(events.length);
    expect(events[0]!.externalId).toBe('competition.upserted:league-1:v1');
  });
});
