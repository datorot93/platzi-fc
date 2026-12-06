/**
 * Payloads con la forma (simplificada) de la API de Sportmonks.
 * Los ids son cadenas estables del proveedor; el BFF los guarda como provider_id.
 * Extensiones propias: `slug` en equipos y jugadores, `is_own_club` y `colors` en equipos.
 */
export interface SmLeague {
  id: string;
  name: string;
  short_code: string;
  type: 'league' | 'cup' | 'international' | 'friendly';
  country_code: string;
  image_path: string | null;
}

export interface SmSeason {
  id: string;
  league_id: string;
  /** '2026/27' */
  name: string;
  starting_at: string;
  ending_at: string;
  is_current: boolean;
}

export interface SmVenue {
  id: string;
  name: string;
  city_name: string;
  capacity: number;
  latitude: number;
  longitude: number;
}

export interface SmTeam {
  id: string;
  name: string;
  short_code: string;
  slug: string;
  image_path: string;
  venue_id: string;
  is_own_club: boolean;
  colors: [string, string];
}

export type SmPosition = 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Attacker';

export interface SmPlayer {
  id: string;
  team_id: string;
  firstname: string;
  lastname: string;
  display_name: string | null;
  slug: string;
  date_of_birth: string;
  nationality_code: string;
  height: number;
  weight: number;
  preferred_foot: 'left' | 'right' | 'both';
  position: SmPosition;
  image_path: string | null;
}

export interface SmSquadEntry {
  id: string;
  player_id: string;
  team_id: string;
  season_id: string;
  jersey_number: number;
}

export interface SmCoach {
  id: string;
  team_id: string;
  name: string;
  role: 'head_coach' | 'assistant_coach' | 'goalkeeper_coach' | 'physio';
  since: string;
}

export interface SmInjury {
  id: string;
  player_id: string;
  reason: string;
  start_date: string;
  expected_return: string | null;
  end_date: string | null;
}

export type SmEventType = 'goal' | 'owngoal' | 'penalty' | 'missed_penalty' | 'yellowcard' | 'redcard' | 'substitution';

/**
 * En `substitution`, player_id es quien entra y related_player_id quien sale.
 * En `owngoal`, team_id es el equipo beneficiado y player_id el jugador rival que marca.
 */
export interface SmEvent {
  id: string;
  type: SmEventType;
  period: 1 | 2;
  minute: number;
  extra_minute: number | null;
  team_id: string;
  player_id: string;
  related_player_id: string | null;
}

export interface SmLineup {
  player_id: string;
  team_id: string;
  type: 'starter' | 'bench';
  /** 'GK' | 'DF' | 'MF' | 'FW' */
  position: string;
  jersey_number: number;
  /** 'fila:columna' para los titulares */
  formation_position: string | null;
  captain: boolean;
}

export interface SmStatistic {
  team_id: string;
  formation: string;
  possession: number;
  shots_total: number;
  shots_on_target: number;
  corners: number;
  fouls: number;
  offsides: number;
}

export interface SmFixture {
  id: string;
  league_id: string;
  season_id: string;
  round: number;
  home_team_id: string;
  away_team_id: string;
  venue_id: string;
  /** ISO en UTC */
  starting_at: string;
  /** NS = no empezado, FT = terminado */
  state: 'NS' | 'FT';
  scores: { home: number; away: number } | null;
  attendance: number | null;
  referee: string | null;
  events: SmEvent[];
  lineups: SmLineup[];
  statistics: SmStatistic[];
}

export interface SmSeasonDump {
  league: SmLeague;
  season: SmSeason;
  venues: SmVenue[];
  teams: SmTeam[];
  players: SmPlayer[];
  squads: SmSquadEntry[];
  coaches: SmCoach[];
  injuries: SmInjury[];
  fixtures: SmFixture[];
}
