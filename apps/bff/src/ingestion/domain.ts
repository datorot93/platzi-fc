/**
 * Comandos del dominio que el writer aplica en sports.*.
 * Las referencias entre entidades son siempre provider_id del proveedor, nunca uuid.
 * Las temporadas no tienen provider_id: se identifican por (competición, nombre).
 */
export type CompetitionType = 'league' | 'cup' | 'international' | 'friendly';
export type PlayerPosition = 'goalkeeper' | 'defender' | 'midfielder' | 'forward';
export type MatchStatus = 'scheduled' | 'live' | 'half_time' | 'finished' | 'postponed' | 'cancelled';
export type MatchEventType =
  | 'goal' | 'own_goal' | 'penalty_goal' | 'penalty_missed' | 'yellow_card' | 'red_card' | 'substitution' | 'var';

export interface SeasonKey {
  competitionProviderId: string;
  seasonName: string;
}

export interface CompetitionSeasonInput {
  providerId: string;
  name: string;
  shortName: string;
  type: CompetitionType;
  countryCode: string | null;
  logoUrl: string | null;
  season: { name: string; startsOn: string; endsOn: string; isCurrent: boolean };
}

export interface TeamInput {
  providerId: string;
  name: string;
  shortName: string;
  slug: string;
  crestUrl: string | null;
  isOwnClub: boolean;
  venue: { providerId: string; name: string; city: string | null; capacity: number | null; location: { lat: number; lng: number } | null };
}

export interface PlayerInput {
  providerId: string;
  slug: string;
  firstName: string;
  lastName: string;
  knownAs: string | null;
  birthDate: string | null;
  nationalityCode: string | null;
  heightCm: number | null;
  weightKg: number | null;
  preferredFoot: 'left' | 'right' | 'both' | null;
  position: PlayerPosition | null;
  photoUrl: string | null;
}

export interface SquadInput {
  teamProviderId: string;
  season: SeasonKey;
  members: { providerId: string; playerProviderId: string; shirtNumber: number | null }[];
}

export interface StaffInput {
  providerId: string;
  teamProviderId: string;
  fullName: string;
  role: string;
  since: string | null;
}

export interface InjuryInput {
  providerId: string;
  playerProviderId: string;
  description: string;
  startedOn: string;
  expectedReturnOn: string | null;
  resolvedOn: string | null;
}

export interface MatchInput {
  providerId: string;
  season: SeasonKey;
  round: string | null;
  homeTeamProviderId: string;
  awayTeamProviderId: string;
  venueProviderId: string | null;
  kickoffAt: string;
  status: MatchStatus;
}

export interface MatchEventInput {
  providerEventId: string;
  period: number | null;
  minute: number;
  extraMinute: number | null;
  type: MatchEventType;
  /** En own_goal, el equipo beneficiado. */
  teamProviderId: string | null;
  playerProviderId: string | null;
  /** En substitution, quien sale; en goal, el asistente. */
  relatedPlayerProviderId: string | null;
}

export interface LineupInput {
  playerProviderId: string;
  teamProviderId: string;
  isStarter: boolean;
  positionLabel: string | null;
  shirtNumber: number | null;
  gridPosition: string | null;
  isCaptain: boolean;
}

export interface TeamStatsInput {
  teamProviderId: string;
  formation: string | null;
  possessionPct: number | null;
  shots: number | null;
  shotsOnTarget: number | null;
  corners: number | null;
  fouls: number | null;
  offsides: number | null;
}

export interface MatchResultInput {
  matchProviderId: string;
  homeScore: number;
  awayScore: number;
  attendance: number | null;
  referee: string | null;
  events: MatchEventInput[];
  lineups: LineupInput[];
  teamStats: TeamStatsInput[];
}

export type DomainCommand =
  | { kind: 'competitionSeason'; input: CompetitionSeasonInput }
  | { kind: 'team'; input: TeamInput }
  | { kind: 'player'; input: PlayerInput }
  | { kind: 'squad'; input: SquadInput }
  | { kind: 'staff'; input: StaffInput }
  | { kind: 'injury'; input: InjuryInput }
  | { kind: 'match'; input: MatchInput }
  | { kind: 'matchResult'; input: MatchResultInput };
