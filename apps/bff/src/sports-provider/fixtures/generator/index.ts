import type { SmCoach, SmFixture, SmInjury, SmSeasonDump, SmTeam, SmVenue } from '../../sportmonks.types';
import { REFEREES, STAFF, TEAMS } from './names';
import { createRng } from './prng';
import { SLOTS, addDays, madridToUtc, roundRobin, roundSaturdays } from './schedule';
import { simulateMatch } from './simulate';
import { slugify } from './slug';
import { buildSquad, type SquadPlayer } from './squads';

export { crestSvg } from './crest';

const LEAGUE_ID = 'league-1';
const SEASON_ID = 'season-2026-27';

/**
 * Genera una temporada ficticia completa y coherente de la Liga Nacional 2026/27.
 * Determinista: la misma semilla produce exactamente el mismo resultado.
 * Los partidos con inicio anterior a `cutoff` están terminados; el resto, programados.
 */
export function generateSeason(opts: { seed: number; cutoff: string }): SmSeasonDump {
  const rng = createRng(opts.seed);
  const cutoff = Date.parse(opts.cutoff);

  const venues: SmVenue[] = [];
  const teams: SmTeam[] = TEAMS.map((t, i) => {
    const n = String(i + 1).padStart(2, '0');
    const slug = slugify(t.name);
    venues.push({
      id: `venue-${n}`,
      name: t.stadium,
      city_name: t.city,
      capacity: i === 0 ? 48_500 : rng.int(9, 45) * 1000,
      latitude: Number((36.5 + rng.next() * 6.5).toFixed(5)),
      longitude: Number((-8.5 + rng.next() * 11).toFixed(5)),
    });
    return {
      id: `team-${n}`,
      name: t.name,
      short_code: t.shortCode,
      slug,
      image_path: `/crests/${slug}.svg`,
      venue_id: `venue-${n}`,
      is_own_club: i === 0,
      colors: t.colors,
    };
  });

  // Platzi FC es fuerte, pero no imbatible.
  const strength = teams.map((_, i) => (i === 0 ? 1.3 : Number((0.7 + rng.next() * 0.6).toFixed(3))));

  const usedSlugs = new Set<string>();
  const squads: SquadPlayer[][] = teams.map((t, i) => buildSquad(rng, i, t.id, SEASON_ID, usedSlugs));

  const ownSquad = squads[0]!;
  const coaches: SmCoach[] = STAFF.map((s, i) => ({
    id: `coach-01-${i + 1}`,
    team_id: teams[0]!.id,
    name: s.name,
    role: s.role,
    since: i === 0 ? '2025-07-01' : '2024-07-01',
  }));
  const injuredRecovered = ownSquad.find((p) => p.player.position === 'Midfielder')!;
  const injuredActive = ownSquad.find((p) => p.player.position === 'Attacker')!;
  const injuries: SmInjury[] = [
    { id: 'injury-01-1', player_id: injuredRecovered.player.id, reason: 'Rotura fibrilar en el isquiotibial', start_date: '2026-09-01', expected_return: '2026-10-15', end_date: '2026-10-12' },
    { id: 'injury-01-2', player_id: injuredActive.player.id, reason: 'Esguince de tobillo', start_date: '2026-11-20', expected_return: '2027-01-15', end_date: null },
  ];
  const isInjured = (playerId: string, date: string) =>
    injuries.some((i) => i.player_id === playerId && i.start_date <= date && (i.end_date === null || date < i.end_date));

  const saturdays = roundSaturdays(38);
  const fixtures: SmFixture[] = roundRobin(teams.length).flatMap((round, r) =>
    round.map(([h, a], m): SmFixture => {
      const slot = SLOTS[m]!;
      const date = addDays(saturdays[r]!, slot.dayOffset);
      const startingAt = madridToUtc(date, slot.time);
      const id = `fixture-r${String(r + 1).padStart(2, '0')}-${String(m + 1).padStart(2, '0')}`;
      const base: SmFixture = {
        id,
        league_id: LEAGUE_ID,
        season_id: SEASON_ID,
        round: r + 1,
        home_team_id: teams[h]!.id,
        away_team_id: teams[a]!.id,
        venue_id: teams[h]!.venue_id,
        starting_at: startingAt,
        state: 'NS',
        scores: null,
        attendance: null,
        referee: null,
        events: [],
        lineups: [],
        statistics: [],
      };
      if (Date.parse(startingAt) >= cutoff) return base;
      const available = (i: number) => squads[i]!.filter((sp) => !isInjured(sp.player.id, date));
      const sim = simulateMatch(
        rng,
        id,
        { teamId: teams[h]!.id, squad: squads[h]!, strength: strength[h]! },
        { teamId: teams[a]!.id, squad: squads[a]!, strength: strength[a]! },
        available(h),
        available(a),
      );
      const capacity = venues[h]!.capacity;
      return {
        ...base,
        state: 'FT',
        scores: sim.scores,
        attendance: Math.round(capacity * (0.6 + rng.next() * 0.38)),
        referee: rng.pick(REFEREES),
        events: sim.events,
        lineups: sim.lineups,
        statistics: sim.statistics,
      };
    }),
  );

  return {
    league: { id: LEAGUE_ID, name: 'Liga Nacional', short_code: 'Liga', type: 'league', country_code: 'ES', image_path: null },
    season: { id: SEASON_ID, league_id: LEAGUE_ID, name: '2026/27', starting_at: '2026-08-15', ending_at: '2027-05-30', is_current: true },
    venues,
    teams,
    players: squads.flat().map((sp) => sp.player),
    squads: squads.flat().map((sp) => sp.entry),
    coaches,
    injuries,
    fixtures,
  };
}
