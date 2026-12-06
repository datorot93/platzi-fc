import type { SmFixture, SmLeague, SmSeason, SmSquadEntry, SmTeam, SmVenue } from './sportmonks.types';

export type ProviderEventType =
  | 'competition.upserted'
  | 'team.upserted'
  | 'player.upserted'
  | 'squad.upserted'
  | 'staff.upserted'
  | 'injury.upserted'
  | 'match.upserted'
  | 'match.finished';

export const PROVIDER_EVENT_TYPES: readonly ProviderEventType[] = [
  'competition.upserted', 'team.upserted', 'player.upserted', 'squad.upserted',
  'staff.upserted', 'injury.upserted', 'match.upserted', 'match.finished',
];

/** Evento tal como llega del proveedor: el payload tiene forma de Sportmonks. */
export interface ProviderEvent {
  externalId: string;
  type: ProviderEventType;
  payload: unknown;
}

/** Capa de adaptadores (plan-cc 1.1): cambiar de proveedor = otra implementación. */
export interface SportsProvider {
  events(): AsyncIterable<ProviderEvent>;
}

// Payloads compuestos (equivalen a los `include` de Sportmonks).
export interface CompetitionPayload { league: SmLeague; season: SmSeason }
export interface TeamPayload { team: SmTeam; venue: SmVenue }
export interface SquadPayload { team_id: string; season: SmSeason; entries: SmSquadEntry[] }
export type FixturePayload = SmFixture & { season: SmSeason };
