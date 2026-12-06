import { describe, expect, it } from 'vitest';
import { FixtureSportsProvider, SEASON_DUMP_PATH } from './fixture-sports-provider';
import type { ProviderEvent } from './sports-provider';
import type { SmFixture } from './sportmonks.types';
import { toDomain } from './sportmonks.mapper';

async function firstOf(type: ProviderEvent['type'], where: (p: SmFixture) => boolean = () => true): Promise<ProviderEvent> {
  for await (const e of new FixtureSportsProvider(SEASON_DUMP_PATH).events()) {
    if (e.type === type && where(e.payload as SmFixture)) return e;
  }
  throw new Error(`no ${type}`);
}

describe('toDomain', () => {
  it('convierte un partido terminado en matchResult con el marcador de los goles', async () => {
    const event = await firstOf('match.finished');
    const fixture = event.payload as SmFixture;
    const cmd = toDomain(event);
    expect(cmd.kind).toBe('matchResult');
    if (cmd.kind !== 'matchResult') return;
    expect(cmd.input.matchProviderId).toBe(fixture.id);
    const homeGoals = cmd.input.events.filter(
      (e) => ['goal', 'penalty_goal', 'own_goal'].includes(e.type) && e.teamProviderId === fixture.home_team_id,
    );
    expect(cmd.input.homeScore).toBe(homeGoals.length);
    expect(cmd.input.lineups.length).toBeGreaterThanOrEqual(40);
  });

  it('mantiene en own_goal el equipo beneficiado', async () => {
    const event = await firstOf('match.finished', (f) => f.events.some((e) => e.type === 'owngoal'));
    const sm = (event.payload as SmFixture).events.find((e) => e.type === 'owngoal')!;
    const cmd = toDomain(event);
    if (cmd.kind !== 'matchResult') throw new Error('kind');
    const og = cmd.input.events.find((e) => e.providerEventId === sm.id)!;
    expect(og.type).toBe('own_goal');
    expect(og.teamProviderId).toBe(sm.team_id);
  });

  it('convierte un jugador con posición del dominio', async () => {
    const cmd = toDomain(await firstOf('player.upserted'));
    expect(cmd.kind).toBe('player');
    if (cmd.kind === 'player') expect(cmd.input.position).toBe('goalkeeper');
  });

  it('rechaza tipos de evento desconocidos', () => {
    expect(() => toDomain({ externalId: 'x', type: 'foo.bar' as never, payload: {} })).toThrow('unsupported event type: foo.bar');
  });
});
