import type { SmEvent, SmLineup, SmPosition, SmStatistic } from '../../sportmonks.types';
import type { Rng } from './prng';
import type { SquadPlayer } from './squads';

const POSITION_CODE: Record<SmPosition, string> = { Goalkeeper: 'GK', Defender: 'DF', Midfielder: 'MF', Attacker: 'FW' };
const SCORER_WEIGHT: Record<SmPosition, number> = { Goalkeeper: 0, Defender: 1, Midfielder: 3, Attacker: 6 };
/** Fin abierto del intervalo en el campo. */
const FULL_TIME = 200;

interface Side {
  teamId: string;
  squad: SquadPlayer[];
  strength: number;
}

interface Interval {
  sp: SquadPlayer;
  from: number;
  to: number;
}

export interface SimulatedMatch {
  scores: { home: number; away: number };
  events: SmEvent[];
  lineups: SmLineup[];
  statistics: SmStatistic[];
}

/** Elige 11 titulares (4-3-3) y 9 suplentes entre los disponibles. */
function pickLineup(rng: Rng, side: Side, available: SquadPlayer[]): { starters: SquadPlayer[]; bench: SquadPlayer[]; lineups: SmLineup[] } {
  const by = (pos: SmPosition) => rng.shuffle(available.filter((p) => p.player.position === pos));
  const gks = by('Goalkeeper');
  const dfs = by('Defender');
  const mfs = by('Midfielder');
  const fws = by('Attacker');
  const starters = [gks[0]!, ...dfs.slice(0, 4), ...mfs.slice(0, 3), ...fws.slice(0, 3)];
  const rest = rng.shuffle([...dfs.slice(4), ...mfs.slice(3), ...fws.slice(3)]);
  const bench = [gks[1]!, ...rest.slice(0, 8)];
  const grid = ['1:1', '2:1', '2:2', '2:3', '2:4', '3:1', '3:2', '3:3', '4:1', '4:2', '4:3'];
  const lineups: SmLineup[] = [
    ...starters.map((sp, i): SmLineup => ({
      player_id: sp.player.id,
      team_id: side.teamId,
      type: 'starter',
      position: POSITION_CODE[sp.player.position],
      jersey_number: sp.entry.jersey_number,
      formation_position: grid[i]!,
      captain: i === 1,
    })),
    ...bench.map((sp): SmLineup => ({
      player_id: sp.player.id,
      team_id: side.teamId,
      type: 'bench',
      position: POSITION_CODE[sp.player.position],
      jersey_number: sp.entry.jersey_number,
      formation_position: null,
      captain: false,
    })),
  ];
  return { starters, bench, lineups };
}

export function simulateMatch(
  rng: Rng,
  fixtureId: string,
  home: Side,
  away: Side,
  availableHome: SquadPlayer[],
  availableAway: SquadPlayer[],
): SimulatedMatch {
  const sides = [home, away] as const;
  const picks = [pickLineup(rng, home, availableHome), pickLineup(rng, away, availableAway)];
  const pitch: Interval[][] = picks.map((p) => p.starters.map((sp) => ({ sp, from: 0, to: FULL_TIME })));
  const raw: Omit<SmEvent, 'id' | 'period'>[] = [];

  const onPitchAt = (side: number, minute: number, outfieldOnly = false) =>
    pitch[side]!.filter((iv) => iv.from <= minute && minute < iv.to && (!outfieldOnly || iv.sp.player.position !== 'Goalkeeper'));

  // Cambios: quien sale está en el campo (y no lo han sacado antes); quien entra sale del banquillo.
  sides.forEach((side, s) => {
    const bench = rng.shuffle(picks[s]!.bench.filter((sp) => sp.player.position !== 'Goalkeeper'));
    const minutes = Array.from({ length: rng.int(0, 5) }, () => rng.int(46, 88)).sort((a, b) => a - b);
    for (const minute of minutes) {
      const candidates = onPitchAt(s, minute, true).filter((iv) => iv.to === FULL_TIME);
      const incoming = bench.shift();
      if (!incoming || candidates.length === 0) break;
      const out = rng.pick(candidates);
      out.to = minute;
      pitch[s]!.push({ sp: incoming, from: minute, to: FULL_TIME });
      raw.push({ type: 'substitution', minute, extra_minute: null, team_id: side.teamId, player_id: incoming.player.id, related_player_id: out.sp.player.id });
    }
  });

  // Rojas (raras y tardías): el expulsado no vuelve a aparecer después.
  sides.forEach((side, s) => {
    if (!rng.chance(0.06)) return;
    const minute = rng.int(60, 89);
    const candidates = onPitchAt(s, minute, true).filter((iv) => iv.to === FULL_TIME);
    if (candidates.length === 0) return;
    const iv = rng.pick(candidates);
    iv.to = minute + 1;
    raw.push({ type: 'redcard', minute, extra_minute: null, team_id: side.teamId, player_id: iv.sp.player.id, related_player_id: null });
  });

  // Amarillas: unas 3 por partido, sin repetir jugador.
  const booked = new Set<string>();
  for (let i = rng.int(1, 5); i > 0; i--) {
    const s = rng.int(0, 1);
    const minute = rng.int(5, 90);
    const candidates = onPitchAt(s, minute).filter((iv) => !booked.has(iv.sp.player.id));
    if (candidates.length === 0) continue;
    const iv = rng.pick(candidates);
    booked.add(iv.sp.player.id);
    raw.push({ type: 'yellowcard', minute, extra_minute: null, team_id: sides[s]!.teamId, player_id: iv.sp.player.id, related_player_id: null });
  }

  // Goles: Poisson según la fuerza relativa.
  const lambdas = [
    Math.min(3, Math.max(0.3, (1.45 * home.strength) / away.strength)),
    Math.min(3, Math.max(0.2, (1.1 * away.strength) / home.strength)),
  ];
  const scores = [0, 0];
  sides.forEach((side, s) => {
    const goals = rng.poisson(lambdas[s]!);
    for (let g = 0; g < goals; g++) {
      const minute = rng.int(1, 90);
      const extra = minute === 90 || minute === 45 ? (rng.chance(0.5) ? rng.int(1, 4) : null) : null;
      const kind = rng.next();
      if (kind < 0.04) {
        // Gol en propia puerta: marca un rival, suma el equipo beneficiado.
        const rivals = onPitchAt(1 - s, minute);
        if (rivals.length === 0) continue;
        const scorer = rng.pick(rivals);
        raw.push({ type: 'owngoal', minute, extra_minute: extra, team_id: side.teamId, player_id: scorer.sp.player.id, related_player_id: null });
      } else {
        const mates = onPitchAt(s, minute, true);
        if (mates.length === 0) continue;
        const scorer = rng.weighted(mates, (iv) => SCORER_WEIGHT[iv.sp.player.position]);
        const isPenalty = kind < 0.12;
        const assistants = mates.filter((iv) => iv !== scorer);
        const assist = !isPenalty && assistants.length > 0 && rng.chance(0.5) ? rng.pick(assistants).sp.player.id : null;
        raw.push({ type: isPenalty ? 'penalty' : 'goal', minute, extra_minute: extra, team_id: side.teamId, player_id: scorer.sp.player.id, related_player_id: assist });
      }
      scores[s]!++;
    }
  });

  raw.sort((a, b) => a.minute - b.minute || (a.extra_minute ?? 0) - (b.extra_minute ?? 0));
  const events: SmEvent[] = raw.map((e, i) => ({
    ...e,
    id: `event-${fixtureId}-${String(i + 1).padStart(2, '0')}`,
    period: e.minute <= 45 ? 1 : 2,
  }));

  const possessionHome = Math.round(Math.min(70, Math.max(30, 50 + (home.strength - away.strength) * 25 + rng.int(-8, 8))));
  const statistics: SmStatistic[] = sides.map((side, s) => {
    const goals = scores[s]!;
    const shots = goals + rng.int(4, 14);
    return {
      team_id: side.teamId,
      formation: '4-3-3',
      possession: s === 0 ? possessionHome : 100 - possessionHome,
      shots_total: shots,
      shots_on_target: goals + rng.int(0, Math.min(6, shots - goals)),
      corners: rng.int(1, 10),
      fouls: rng.int(6, 18),
      offsides: rng.int(0, 5),
    };
  });

  return { scores: { home: scores[0]!, away: scores[1]! }, events, lineups: [...picks[0]!.lineups, ...picks[1]!.lineups], statistics };
}
