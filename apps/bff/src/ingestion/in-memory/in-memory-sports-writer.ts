import type {
  CompetitionSeasonInput, InjuryInput, LineupInput, MatchEventInput, MatchInput, MatchResultInput, PlayerInput,
  SquadInput, StaffInput, TeamInput, TeamStatsInput,
} from '../domain';
import { MissingDependencyError, type SportsWriter } from '../sports-writer';

interface StoredMatch extends MatchInput {
  homeScore: number | null;
  awayScore: number | null;
}

/**
 * sports.* en memoria para tests. Reproduce las restricciones que importan:
 * upsert por provider_id y fallo si falta una referencia (como una FK).
 */
export class InMemorySportsWriter implements SportsWriter {
  /** Número de escrituras completadas (solo para tests). */
  writes = 0;
  private readonly seasons = new Map<string, CompetitionSeasonInput['season']>();
  private readonly competitions = new Map<string, CompetitionSeasonInput>();
  private readonly teams = new Map<string, TeamInput>();
  private readonly players = new Map<string, PlayerInput>();
  private readonly squads = new Map<string, SquadInput['members'][number] & { teamProviderId: string }>();
  private readonly staff = new Map<string, StaffInput>();
  private readonly injuries = new Map<string, InjuryInput>();
  private readonly matches = new Map<string, StoredMatch>();
  private readonly events = new Map<string, MatchEventInput[]>();
  private readonly lineups = new Map<string, LineupInput[]>();
  private readonly stats = new Map<string, TeamStatsInput[]>();

  private need<T>(map: Map<string, T>, entity: string, id: string | null): void {
    if (id !== null && !map.has(id)) throw new MissingDependencyError(entity, id);
  }

  private needSeason(key: { competitionProviderId: string; seasonName: string }): void {
    this.need(this.seasons, 'season', `${key.competitionProviderId}/${key.seasonName}`);
  }

  async upsertCompetitionSeason(i: CompetitionSeasonInput): Promise<void> {
    this.competitions.set(i.providerId, i);
    if (i.season.isCurrent) {
      for (const [key, s] of this.seasons) if (key.startsWith(`${i.providerId}/`)) s.isCurrent = false;
    }
    this.seasons.set(`${i.providerId}/${i.season.name}`, { ...i.season });
    this.writes++;
  }

  async upsertTeam(i: TeamInput): Promise<void> {
    this.teams.set(i.providerId, i);
    this.writes++;
  }

  async upsertPlayer(i: PlayerInput): Promise<void> {
    this.players.set(i.providerId, i);
    this.writes++;
  }

  async upsertSquad(i: SquadInput): Promise<void> {
    this.need(this.teams, 'team', i.teamProviderId);
    this.needSeason(i.season);
    for (const m of i.members) this.need(this.players, 'player', m.playerProviderId);
    for (const m of i.members) this.squads.set(m.providerId, { ...m, teamProviderId: i.teamProviderId });
    this.writes++;
  }

  async upsertStaff(i: StaffInput): Promise<void> {
    this.need(this.teams, 'team', i.teamProviderId);
    this.staff.set(i.providerId, i);
    this.writes++;
  }

  async upsertInjury(i: InjuryInput): Promise<void> {
    this.need(this.players, 'player', i.playerProviderId);
    this.injuries.set(i.providerId, i);
    this.writes++;
  }

  async upsertMatch(i: MatchInput): Promise<void> {
    this.needSeason(i.season);
    this.need(this.teams, 'team', i.homeTeamProviderId);
    this.need(this.teams, 'team', i.awayTeamProviderId);
    const prev = this.matches.get(i.providerId);
    this.matches.set(i.providerId, { ...i, homeScore: prev?.homeScore ?? null, awayScore: prev?.awayScore ?? null });
    this.writes++;
  }

  async replaceMatchResult(i: MatchResultInput): Promise<{ seasonProviderKey: string }> {
    const match = this.matches.get(i.matchProviderId);
    if (!match) throw new MissingDependencyError('match', i.matchProviderId);
    for (const e of i.events) {
      this.need(this.teams, 'team', e.teamProviderId);
      this.need(this.players, 'player', e.playerProviderId);
      this.need(this.players, 'player', e.relatedPlayerProviderId);
    }
    for (const l of i.lineups) this.need(this.players, 'player', l.playerProviderId);
    this.matches.set(i.matchProviderId, { ...match, status: 'finished', homeScore: i.homeScore, awayScore: i.awayScore });
    this.events.set(i.matchProviderId, [...i.events]);
    this.lineups.set(i.matchProviderId, [...i.lineups]);
    this.stats.set(i.matchProviderId, [...i.teamStats]);
    this.writes++;
    return { seasonProviderKey: `${match.season.competitionProviderId}/${match.season.seasonName}` };
  }

  // Accesores solo para tests.
  match(providerId: string): StoredMatch | undefined {
    return this.matches.get(providerId);
  }

  matchEvents(providerId: string): MatchEventInput[] {
    return this.events.get(providerId) ?? [];
  }

  counts(): Record<string, number> {
    const sum = (m: Map<string, unknown[]>) => [...m.values()].reduce((n, v) => n + v.length, 0);
    return {
      teams: this.teams.size,
      players: this.players.size,
      squadMemberships: this.squads.size,
      staff: this.staff.size,
      injuries: this.injuries.size,
      matches: this.matches.size,
      events: sum(this.events),
      lineups: sum(this.lineups),
      teamStats: sum(this.stats),
    };
  }
}
