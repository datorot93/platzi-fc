/**
 * Contratos de la API de lectura del BFF (/v1). Los comparten el BFF y el front.
 * Fechas en ISO 8601. Los slugs de temporada son '2026-27'.
 */
export type MatchStatus = 'scheduled' | 'live' | 'half_time' | 'finished' | 'postponed' | 'cancelled';
export type PlayerPosition = 'goalkeeper' | 'defender' | 'midfielder' | 'forward';
export type MatchEventType =
  | 'goal' | 'own_goal' | 'penalty_goal' | 'penalty_missed' | 'yellow_card' | 'red_card' | 'substitution' | 'var';

export interface TeamRef {
  slug: string;
  name: string;
  shortName: string;
  crestUrl: string | null;
  isOwnClub: boolean;
}

export interface CompetitionRef {
  slug: string;
  name: string;
}

export interface MatchSummary {
  seasonSlug: string;
  slug: string;
  competition: CompetitionRef;
  round: string | null;
  kickoffAt: string;
  status: MatchStatus;
  home: TeamRef;
  away: TeamRef;
  homeScore: number | null;
  awayScore: number | null;
  venueName: string | null;
}

export interface PersonRef {
  slug: string;
  name: string;
}

export interface MatchEventDto {
  minute: number;
  extraMinute: number | null;
  type: MatchEventType;
  side: 'home' | 'away';
  player: PersonRef | null;
  /** En un cambio, quien sale; en un gol, quien asiste. */
  relatedPlayer: PersonRef | null;
}

export interface LineupPlayer {
  player: PersonRef;
  shirtNumber: number | null;
  positionLabel: string | null;
  isStarter: boolean;
  isCaptain: boolean;
}

export interface TeamMatchStats {
  formation: string | null;
  possessionPct: number | null;
  shots: number | null;
  shotsOnTarget: number | null;
  corners: number | null;
  fouls: number | null;
  offsides: number | null;
}

export interface MatchDetail extends MatchSummary {
  referee: string | null;
  attendance: number | null;
  events: MatchEventDto[];
  lineups: { home: LineupPlayer[]; away: LineupPlayer[] };
  stats: { home: TeamMatchStats | null; away: TeamMatchStats | null };
}

export interface SquadPlayer {
  slug: string;
  name: string;
  shirtNumber: number | null;
  position: PlayerPosition | null;
  nationalityCode: string | null;
  photoUrl: string | null;
}

export interface SquadResponse {
  team: TeamRef;
  seasonSlug: string;
  players: SquadPlayer[];
  staff: { fullName: string; role: string }[];
  injured: { player: PersonRef; description: string; expectedReturnOn: string | null }[];
}

export interface PlayerSeasonNumbers {
  appearances: number;
  starts: number;
  goals: number;
  yellowCards: number;
  redCards: number;
}

export interface PlayerDetail extends SquadPlayer {
  firstName: string;
  lastName: string;
  birthDate: string | null;
  heightCm: number | null;
  weightKg: number | null;
  preferredFoot: 'left' | 'right' | 'both' | null;
  season: PlayerSeasonNumbers;
}

export interface StandingRow {
  position: number;
  team: TeamRef;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  form: string | null;
}

export interface StandingsResponse {
  competition: CompetitionRef;
  seasonSlug: string;
  rows: StandingRow[];
}

export interface HomeSummary {
  nextMatch: MatchSummary | null;
  lastMatch: MatchSummary | null;
  /** Clasificación resumida: 5 posiciones alrededor del club. */
  standings: StandingsResponse | null;
}
