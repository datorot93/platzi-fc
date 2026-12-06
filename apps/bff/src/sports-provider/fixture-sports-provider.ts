import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type {
  CompetitionPayload, FixturePayload, ProviderEvent, ProviderEventType, SportsProvider, SquadPayload, TeamPayload,
} from './sports-provider';
import type { SmSeasonDump } from './sportmonks.types';

/** Temporada ficticia generada por `pnpm fixtures:generate`. */
export const SEASON_DUMP_PATH = resolve(__dirname, '../../fixtures/season-2026-27.json');

export function loadDump(path: string): SmSeasonDump {
  return JSON.parse(readFileSync(path, 'utf8')) as SmSeasonDump;
}

const event = (type: ProviderEventType, providerId: string, payload: unknown, version = 1): ProviderEvent => ({
  externalId: `${type}:${providerId}:v${version}`,
  type,
  payload,
});

/**
 * Proveedor simulado: emite la temporada del fixture en el orden de sus dependencias
 * (competición → equipos → jugadores → plantillas → cuerpo técnico → lesiones → calendario → resultados).
 */
export class FixtureSportsProvider implements SportsProvider {
  constructor(private readonly dumpPath: string = SEASON_DUMP_PATH) {}

  async *events(): AsyncIterable<ProviderEvent> {
    const d = loadDump(this.dumpPath);
    const { season } = d;
    yield event('competition.upserted', d.league.id, { league: d.league, season } satisfies CompetitionPayload);
    for (const team of d.teams) {
      const venue = d.venues.find((v) => v.id === team.venue_id)!;
      yield event('team.upserted', team.id, { team, venue } satisfies TeamPayload);
    }
    for (const p of d.players) yield event('player.upserted', p.id, p);
    for (const team of d.teams) {
      const entries = d.squads.filter((s) => s.team_id === team.id);
      yield event('squad.upserted', `${season.id}-${team.id}`, { team_id: team.id, season, entries } satisfies SquadPayload);
    }
    for (const c of d.coaches) yield event('staff.upserted', c.id, c);
    for (const i of d.injuries) yield event('injury.upserted', i.id, i);
    // Calendario publicado antes de jugarse: todos los partidos como programados y sin resultado.
    for (const f of d.fixtures) {
      const scheduled: FixturePayload = { ...f, season, state: 'NS', scores: null, attendance: null, referee: null, events: [], lineups: [], statistics: [] };
      yield event('match.upserted', f.id, scheduled);
    }
    const finished = d.fixtures.filter((f) => f.state === 'FT').sort((a, b) => a.starting_at.localeCompare(b.starting_at));
    for (const f of finished) yield event('match.finished', f.id, { ...f, season } satisfies FixturePayload);
  }
}
