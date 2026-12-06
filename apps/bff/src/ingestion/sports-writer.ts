import type {
  CompetitionSeasonInput, InjuryInput, MatchInput, MatchResultInput, PlayerInput, SquadInput, StaffInput, TeamInput,
} from './domain';

/** Falta una entidad referenciada por provider_id (equivale a una violación de FK). */
export class MissingDependencyError extends Error {
  constructor(entity: string, providerId: string) {
    super(`missing ${entity}: ${providerId}`);
    this.name = 'MissingDependencyError';
  }
}

/** Escritura idempotente en sports.*. Cada método es atómico. */
export interface SportsWriter {
  /** is_current es exclusivo por competición. */
  upsertCompetitionSeason(i: CompetitionSeasonInput): Promise<void>;
  upsertTeam(i: TeamInput): Promise<void>;
  upsertPlayer(i: PlayerInput): Promise<void>;
  upsertSquad(i: SquadInput): Promise<void>;
  upsertStaff(i: StaffInput): Promise<void>;
  upsertInjury(i: InjuryInput): Promise<void>;
  upsertMatch(i: MatchInput): Promise<void>;
  /** Reemplaza eventos, alineaciones y estadísticas, marca el partido como terminado y recalcula la clasificación. */
  replaceMatchResult(i: MatchResultInput): Promise<{ seasonProviderKey: string }>;
}

export const SPORTS_WRITER = Symbol('SPORTS_WRITER');
