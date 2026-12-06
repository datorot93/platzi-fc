import { Inject, Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  CompetitionSeasonInput, InjuryInput, MatchInput, MatchResultInput, PlayerInput, SeasonKey, SquadInput, StaffInput, TeamInput,
} from '../domain';
import { MissingDependencyError, type SportsWriter } from '../sports-writer';

type Tx = Prisma.TransactionClient;
const date = (d: string | null): Date | null => (d ? new Date(`${d.slice(0, 10)}T00:00:00Z`) : null);

/**
 * Escritura en sports.* con upserts por provider_id (plan-cc A.1).
 * Si falta una referencia lanza MissingDependencyError: el evento queda `failed` y se reintenta al reenviarlo.
 */
@Injectable()
export class PrismaSportsWriter implements SportsWriter {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private async seasonId(tx: Tx, key: SeasonKey): Promise<{ id: string; competitionId: string }> {
    const s = await tx.seasons.findFirst({
      where: { name: key.seasonName, competitions: { provider_id: key.competitionProviderId } },
      select: { id: true, competition_id: true },
    });
    if (!s) throw new MissingDependencyError('season', `${key.competitionProviderId}/${key.seasonName}`);
    return { id: s.id, competitionId: s.competition_id };
  }

  private async ids(
    tx: Tx,
    model: 'teams' | 'players' | 'venues',
    providerIds: (string | null)[],
  ): Promise<Map<string, string>> {
    const wanted = [...new Set(providerIds.filter((p): p is string => p !== null))];
    const args = { where: { provider_id: { in: wanted } }, select: { id: true, provider_id: true } };
    const rows: { id: string; provider_id: string | null }[] =
      model === 'teams' ? await tx.teams.findMany(args) : model === 'players' ? await tx.players.findMany(args) : await tx.venues.findMany(args);
    const map = new Map(rows.map((r) => [r.provider_id!, r.id]));
    const missing = wanted.find((p) => !map.has(p));
    if (missing) throw new MissingDependencyError(model.slice(0, -1), missing);
    return map;
  }

  private ref(map: Map<string, string>, providerId: string | null): string | null {
    return providerId === null ? null : map.get(providerId)!;
  }

  async upsertCompetitionSeason(i: CompetitionSeasonInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const data = { name: i.name, short_name: i.shortName, type: i.type, country_code: i.countryCode, logo_url: i.logoUrl };
      const c = await tx.competitions.upsert({ where: { provider_id: i.providerId }, create: { provider_id: i.providerId, ...data }, update: data });
      if (i.season.isCurrent) {
        await tx.seasons.updateMany({ where: { competition_id: c.id, is_current: true, NOT: { name: i.season.name } }, data: { is_current: false } });
      }
      const season = { starts_on: date(i.season.startsOn)!, ends_on: date(i.season.endsOn)!, is_current: i.season.isCurrent };
      // Sin upsert nativo: Prisma elige como ON CONFLICT el índice parcial de "una temporada actual" y falla (42P10).
      const key = { competition_id_name: { competition_id: c.id, name: i.season.name } };
      const existing = await tx.seasons.findUnique({ where: key, select: { id: true } });
      if (existing) await tx.seasons.update({ where: { id: existing.id }, data: season });
      else await tx.seasons.create({ data: { competition_id: c.id, name: i.season.name, ...season } });
    });
  }

  async upsertTeam(i: TeamInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const v = i.venue;
      const venue = { name: v.name, city: v.city, capacity: v.capacity };
      const row = await tx.venues.upsert({ where: { provider_id: v.providerId }, create: { provider_id: v.providerId, ...venue }, update: venue });
      if (v.location) {
        await tx.$executeRaw`update sports.venues set location = extensions.st_setsrid(extensions.st_makepoint(${v.location.lng}, ${v.location.lat}), 4326)::extensions.geography where id = ${row.id}::uuid`;
      }
      const team = {
        name: i.name, short_name: i.shortName, slug: i.slug, crest_url: i.crestUrl, is_own_club: i.isOwnClub,
        squad: i.isOwnClub ? ('first_team' as const) : null,
      };
      await tx.teams.upsert({ where: { provider_id: i.providerId }, create: { provider_id: i.providerId, ...team }, update: team });
    });
  }

  async upsertPlayer(i: PlayerInput): Promise<void> {
    const data = {
      slug: i.slug, first_name: i.firstName, last_name: i.lastName, known_as: i.knownAs, birth_date: date(i.birthDate),
      nationality_code: i.nationalityCode, height_cm: i.heightCm, weight_kg: i.weightKg, preferred_foot: i.preferredFoot,
      position: i.position, photo_url: i.photoUrl,
    };
    await this.prisma.players.upsert({ where: { provider_id: i.providerId }, create: { provider_id: i.providerId, ...data }, update: data });
  }

  async upsertSquad(i: SquadInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const teams = await this.ids(tx, 'teams', [i.teamProviderId]);
      const season = await this.seasonId(tx, i.season);
      const players = await this.ids(tx, 'players', i.members.map((m) => m.playerProviderId));
      for (const m of i.members) {
        const data = {
          player_id: players.get(m.playerProviderId)!, team_id: teams.get(i.teamProviderId)!, season_id: season.id,
          shirt_number: m.shirtNumber, status: 'active' as const,
        };
        await tx.squad_memberships.upsert({ where: { provider_id: m.providerId }, create: { provider_id: m.providerId, ...data }, update: data });
      }
    }, { timeout: 30_000 });
  }

  async upsertStaff(i: StaffInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const teams = await this.ids(tx, 'teams', [i.teamProviderId]);
      const data = { team_id: teams.get(i.teamProviderId)!, full_name: i.fullName, role: i.role, since: date(i.since) };
      await tx.staff.upsert({ where: { provider_id: i.providerId }, create: { provider_id: i.providerId, ...data }, update: data });
    });
  }

  async upsertInjury(i: InjuryInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const players = await this.ids(tx, 'players', [i.playerProviderId]);
      const data = {
        player_id: players.get(i.playerProviderId)!, description: i.description, started_on: date(i.startedOn)!,
        expected_return_on: date(i.expectedReturnOn), resolved_on: date(i.resolvedOn),
      };
      await tx.injuries.upsert({ where: { provider_id: i.providerId }, create: { provider_id: i.providerId, ...data }, update: data });
    });
  }

  async upsertMatch(i: MatchInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const season = await this.seasonId(tx, i.season);
      const teams = await this.ids(tx, 'teams', [i.homeTeamProviderId, i.awayTeamProviderId]);
      const venues = await this.ids(tx, 'venues', [i.venueProviderId]);
      const data = {
        competition_id: season.competitionId, season_id: season.id, round: i.round,
        home_team_id: teams.get(i.homeTeamProviderId)!, away_team_id: teams.get(i.awayTeamProviderId)!,
        venue_id: this.ref(venues, i.venueProviderId), kickoff_at: new Date(i.kickoffAt),
      };
      const existing = await tx.matches.findUnique({ where: { provider_id: i.providerId }, select: { status: true } });
      // Un partido ya terminado no vuelve a 'scheduled' por un reenvío del calendario.
      const status = existing?.status === 'finished' && i.status === 'scheduled' ? 'finished' : i.status;
      await tx.matches.upsert({
        where: { provider_id: i.providerId },
        create: { provider_id: i.providerId, ...data, status },
        update: { ...data, status },
      });
    });
  }

  async replaceMatchResult(i: MatchResultInput): Promise<{ seasonProviderKey: string }> {
    return this.prisma.$transaction(async (tx) => {
      const match = await tx.matches.findUnique({
        where: { provider_id: i.matchProviderId },
        select: { id: true, season_id: true, seasons: { select: { name: true, competitions: { select: { provider_id: true } } } } },
      });
      if (!match) throw new MissingDependencyError('match', i.matchProviderId);
      const teams = await this.ids(tx, 'teams', [
        ...i.events.map((e) => e.teamProviderId), ...i.lineups.map((l) => l.teamProviderId), ...i.teamStats.map((s) => s.teamProviderId),
      ]);
      const players = await this.ids(tx, 'players', [
        ...i.events.flatMap((e) => [e.playerProviderId, e.relatedPlayerProviderId]), ...i.lineups.map((l) => l.playerProviderId),
      ]);

      await tx.matches.update({
        where: { id: match.id },
        data: { status: 'finished', home_score: i.homeScore, away_score: i.awayScore, attendance: i.attendance, referee: i.referee, minute: null },
      });
      // Una corrección del proveedor reemplaza todo el detalle: nunca quedan eventos obsoletos.
      await tx.match_events.deleteMany({ where: { match_id: match.id } });
      await tx.lineups.deleteMany({ where: { match_id: match.id } });
      await tx.match_team_stats.deleteMany({ where: { match_id: match.id } });
      await tx.match_events.createMany({
        data: i.events.map((e) => ({
          match_id: match.id, provider_event_id: e.providerEventId, period: e.period, minute: e.minute, extra_minute: e.extraMinute,
          type: e.type, team_id: this.ref(teams, e.teamProviderId), player_id: this.ref(players, e.playerProviderId),
          related_player_id: this.ref(players, e.relatedPlayerProviderId),
        })),
      });
      await tx.lineups.createMany({
        data: i.lineups.map((l) => ({
          match_id: match.id, player_id: players.get(l.playerProviderId)!, team_id: teams.get(l.teamProviderId)!,
          is_starter: l.isStarter, position_label: l.positionLabel, shirt_number: l.shirtNumber, grid_position: l.gridPosition, is_captain: l.isCaptain,
        })),
      });
      await tx.match_team_stats.createMany({
        data: i.teamStats.map((s) => ({
          match_id: match.id, team_id: teams.get(s.teamProviderId)!, formation: s.formation, possession_pct: s.possessionPct,
          shots: s.shots, shots_on_target: s.shotsOnTarget, corners: s.corners, fouls: s.fouls, offsides: s.offsides,
        })),
      });
      await tx.$executeRaw`select sports.recalculate_standings(${match.season_id}::uuid)`;
      return { seasonProviderKey: `${match.seasons.competitions.provider_id}/${match.seasons.name}` };
    }, { timeout: 30_000 });
  }
}
