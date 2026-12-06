import type { HomeSummary, MatchDetail, MatchSummary, PlayerDetail, SquadResponse, StandingsResponse } from '@platzifc/types';

/** Lecturas de la temporada actual (la `is_current` de la liga del club). null = no existe. */
export interface SportsReader {
  getSquad(): Promise<SquadResponse | null>;
  getPlayer(slug: string): Promise<PlayerDetail | null>;
  listOwnMatches(status: 'scheduled' | 'finished'): Promise<MatchSummary[]>;
  getMatch(seasonSlug: string, matchSlug: string): Promise<MatchDetail | null>;
  getStandings(competitionSlug: string): Promise<StandingsResponse | null>;
  getHomeSummary(): Promise<HomeSummary>;
}

export const SPORTS_READER = Symbol('SPORTS_READER');
