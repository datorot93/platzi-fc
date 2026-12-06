import { describe, expect, it } from 'vitest';
import type { SmFixture, SmSeasonDump } from '../../sportmonks.types';
import { generateSeason } from './index';

const cutoff = '2026-12-05T00:00:00+01:00';
const s: SmSeasonDump = generateSeason({ seed: 2026, cutoff });
const finished = s.fixtures.filter((f) => f.state === 'FT');
const GOAL_TYPES = new Set(['goal', 'penalty', 'owngoal']);

/** Intervalos [entra, sale) de cada jugador según alineación, cambios y rojas. */
function pitchIntervals(f: SmFixture): Map<string, { from: number; to: number }> {
  const intervals = new Map<string, { from: number; to: number }>();
  for (const l of f.lineups) if (l.type === 'starter') intervals.set(l.player_id, { from: 0, to: Infinity });
  for (const e of f.events) {
    if (e.type === 'substitution') {
      const out = intervals.get(e.related_player_id ?? '');
      if (out) out.to = e.minute;
      intervals.set(e.player_id, { from: e.minute, to: Infinity });
    }
    if (e.type === 'redcard') {
      const p = intervals.get(e.player_id);
      if (p) p.to = e.minute + 1;
    }
  }
  return intervals;
}

const onPitch = (iv: Map<string, { from: number; to: number }>, player: string, minute: number) => {
  const i = iv.get(player);
  return !!i && i.from <= minute && minute < i.to;
};

describe('generateSeason', () => {
  it('es determinista con la misma semilla', () => {
    expect(generateSeason({ seed: 2026, cutoff })).toEqual(s);
  });

  it('tiene 20 equipos y 380 partidos a doble vuelta', () => {
    expect(s.teams).toHaveLength(20);
    expect(s.fixtures).toHaveLength(380);
    for (const t of s.teams) {
      const games = s.fixtures.filter((f) => f.home_team_id === t.id || f.away_team_id === t.id);
      expect(games).toHaveLength(38);
      expect(games.filter((f) => f.home_team_id === t.id)).toHaveLength(19);
    }
    const pairs = new Set(s.fixtures.map((f) => `${f.home_team_id}|${f.away_team_id}`));
    expect(pairs.size).toBe(380);
  });

  it('marca como terminados solo los partidos anteriores al corte y respeta las fechas de la temporada', () => {
    const cut = Date.parse(cutoff);
    for (const f of s.fixtures) {
      const k = Date.parse(f.starting_at);
      expect(f.state === 'FT').toBe(k < cut);
      expect(k).toBeGreaterThanOrEqual(Date.parse('2026-08-15T00:00:00+02:00'));
      expect(k).toBeLessThan(Date.parse('2027-05-31T00:00:00+02:00'));
    }
    expect(finished.length).toBeGreaterThan(100);
  });

  it('cuadra el marcador con los goles de cada lado', () => {
    for (const f of finished) {
      const goals = f.events.filter((e) => GOAL_TYPES.has(e.type));
      expect(goals.filter((e) => e.team_id === f.home_team_id)).toHaveLength(f.scores!.home);
      expect(goals.filter((e) => e.team_id === f.away_team_id)).toHaveLength(f.scores!.away);
    }
  });

  it('solo hay goles y tarjetas de jugadores que estaban en el campo', () => {
    for (const f of finished) {
      const iv = pitchIntervals(f);
      for (const e of f.events) {
        if (e.type === 'substitution') continue;
        expect(onPitch(iv, e.player_id, e.minute), `${f.id} ${e.id}`).toBe(true);
      }
    }
  });

  it('los cambios sacan a alguien del campo y meten a alguien del banquillo', () => {
    for (const f of finished) {
      const bench = new Set(f.lineups.filter((l) => l.type === 'bench').map((l) => l.player_id));
      const iv = new Map<string, { from: number; to: number }>();
      for (const l of f.lineups) if (l.type === 'starter') iv.set(l.player_id, { from: 0, to: Infinity });
      for (const e of f.events.filter((x) => x.type === 'substitution')) {
        expect(onPitch(iv, e.related_player_id!, e.minute)).toBe(true);
        expect(bench.has(e.player_id)).toBe(true);
        bench.delete(e.player_id);
        iv.get(e.related_player_id!)!.to = e.minute;
        iv.set(e.player_id, { from: e.minute, to: Infinity });
      }
    }
  });

  it('no repite dorsales en un equipo y los slugs de jugador son únicos', () => {
    for (const t of s.teams) {
      const numbers = s.squads.filter((q) => q.team_id === t.id).map((q) => q.jersey_number);
      expect(numbers).toHaveLength(25);
      expect(new Set(numbers).size).toBe(25);
    }
    expect(new Set(s.players.map((p) => p.slug)).size).toBe(s.players.length);
  });

  it('tiene exactamente un club propio con slug platzi-fc', () => {
    const own = s.teams.filter((t) => t.is_own_club);
    expect(own).toHaveLength(1);
    expect(own[0]!.slug).toBe('platzi-fc');
  });
});
