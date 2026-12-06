import type { LineupPlayer, MatchEventDto, MatchSummary, SquadPlayer, StandingRow, TeamRef } from '@platzifc/types';

/** Datos ficticios para tests y stories de los componentes de datos. */
export const ownTeam: TeamRef = { slug: 'platzi-fc', name: 'Platzi FC', shortName: 'PFC', crestUrl: null, isOwnClub: true };
export const rivalTeam: TeamRef = { slug: 'union-ribera', name: 'Unión Ribera', shortName: 'URI', crestUrl: null, isOwnClub: false };

export const finishedMatch: MatchSummary = {
  seasonSlug: '2026-27',
  slug: 'platzi-fc-vs-union-ribera-2026-10-04',
  competition: { slug: 'liga', name: 'Liga Nacional' },
  round: '8',
  kickoffAt: '2026-10-04T16:30:00Z',
  status: 'finished',
  home: ownTeam,
  away: rivalTeam,
  homeScore: 2,
  awayScore: 1,
  venueName: 'Estadio Platzi',
};

export const scheduledMatch: MatchSummary = {
  ...finishedMatch,
  slug: 'union-ribera-vs-platzi-fc-2026-12-12',
  kickoffAt: '2026-12-12T17:30:00Z',
  status: 'scheduled',
  home: rivalTeam,
  away: ownTeam,
  homeScore: null,
  awayScore: null,
};

export const standingRows: StandingRow[] = Array.from({ length: 20 }, (_, i) => ({
  position: i + 1,
  team: i === 2 ? ownTeam : { slug: `equipo-${i + 1}`, name: `Equipo ${i + 1}`, shortName: `E${i + 1}`, crestUrl: null, isOwnClub: false },
  played: 13,
  won: 13 - i > 0 ? Math.max(0, 9 - Math.floor(i / 2)) : 0,
  drawn: 2,
  lost: Math.min(11, Math.floor(i / 2) + 2),
  goalsFor: 30 - i,
  goalsAgainst: 10 + i,
  goalDiff: 20 - 2 * i,
  points: 40 - 2 * i,
  form: 'WWDLW',
}));

export const squadPlayer: SquadPlayer = {
  slug: 'mateo-vega', name: 'Mateo Vega', shirtNumber: 9, position: 'forward', nationalityCode: 'ES', photoUrl: null,
};

export const events: MatchEventDto[] = [
  { minute: 12, extraMinute: null, type: 'goal', side: 'home', player: { slug: 'mateo-vega', name: 'Mateo Vega' }, relatedPlayer: { slug: 'leo-ortega', name: 'Leo Ortega' } },
  { minute: 45, extraMinute: 2, type: 'yellow_card', side: 'away', player: { slug: 'ivan-mora', name: 'Iván Mora' }, relatedPlayer: null },
  { minute: 67, extraMinute: null, type: 'substitution', side: 'home', player: { slug: 'hugo-pena', name: 'Hugo Peña' }, relatedPlayer: { slug: 'mateo-vega', name: 'Mateo Vega' } },
];

export const lineup: LineupPlayer[] = [
  { player: { slug: 'pablo-soler', name: 'Pablo Soler' }, shirtNumber: 1, positionLabel: 'GK', isStarter: true, isCaptain: false },
  { player: { slug: 'leo-ortega', name: 'Leo Ortega' }, shirtNumber: 4, positionLabel: 'DF', isStarter: true, isCaptain: true },
  { player: { slug: 'hugo-pena', name: 'Hugo Peña' }, shirtNumber: 17, positionLabel: 'FW', isStarter: false, isCaptain: false },
];

export const eventTypeLabels = {
  goal: 'Gol', own_goal: 'Gol en propia puerta', penalty_goal: 'Gol de penalti', penalty_missed: 'Penalti fallado',
  yellow_card: 'Tarjeta amarilla', red_card: 'Tarjeta roja', substitution: 'Cambio', var: 'VAR',
} as const;
