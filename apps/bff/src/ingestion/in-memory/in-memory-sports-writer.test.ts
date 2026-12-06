import { describe, expect, it } from 'vitest';
import type { MatchResultInput } from '../domain';
import { MissingDependencyError } from '../sports-writer';
import { InMemorySportsWriter } from './in-memory-sports-writer';

async function seeded(): Promise<InMemorySportsWriter> {
  const w = new InMemorySportsWriter();
  await w.upsertCompetitionSeason({
    providerId: 'l', name: 'Liga', shortName: 'Liga', type: 'league', countryCode: 'ES', logoUrl: null,
    season: { name: '2026/27', startsOn: '2026-08-15', endsOn: '2027-05-30', isCurrent: true },
  });
  for (const t of ['h', 'a']) {
    await w.upsertTeam({ providerId: t, name: t, shortName: t, slug: t, crestUrl: null, isOwnClub: t === 'h', venue: { providerId: `v-${t}`, name: 'v', city: null, capacity: null, location: null } });
    await w.upsertPlayer({ providerId: `p-${t}`, slug: `p-${t}`, firstName: 'P', lastName: t, knownAs: null, birthDate: null, nationalityCode: null, heightCm: null, weightKg: null, preferredFoot: null, position: 'forward', photoUrl: null });
  }
  await w.upsertMatch({ providerId: 'm', season: { competitionProviderId: 'l', seasonName: '2026/27' }, round: '1', homeTeamProviderId: 'h', awayTeamProviderId: 'a', venueProviderId: 'v-h', kickoffAt: '2026-08-15T14:00:00Z', status: 'scheduled' });
  return w;
}

const goal = (id: string) => ({ providerEventId: id, period: 1, minute: 10, extraMinute: null, type: 'goal' as const, teamProviderId: 'h', playerProviderId: 'p-h', relatedPlayerProviderId: null });
const result = (goals: string[]): MatchResultInput => ({
  matchProviderId: 'm', homeScore: goals.length, awayScore: 0, attendance: null, referee: null,
  events: goals.map(goal),
  lineups: [{ playerProviderId: 'p-h', teamProviderId: 'h', isStarter: true, positionLabel: 'FW', shirtNumber: 9, gridPosition: '4:2', isCaptain: false }],
  teamStats: [],
});

describe('InMemorySportsWriter', () => {
  it('replaceMatchResult reemplaza los eventos de una corrección del proveedor', async () => {
    const w = await seeded();
    await w.replaceMatchResult(result(['e1', 'e2']));
    await w.replaceMatchResult(result(['e1']));
    expect(w.matchEvents('m').map((e) => e.providerEventId)).toEqual(['e1']);
    expect(w.match('m')?.homeScore).toBe(1);
    expect(w.match('m')?.status).toBe('finished');
  });

  it('falla si falta una dependencia, como la FK', async () => {
    const w = new InMemorySportsWriter();
    await expect(w.upsertSquad({ teamProviderId: 'x', season: { competitionProviderId: 'l', seasonName: '2026/27' }, members: [] })).rejects.toBeInstanceOf(MissingDependencyError);
  });
});
