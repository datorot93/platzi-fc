import { Inject, Injectable } from '@nestjs/common';
import type {
  CompetitionRef, HomeSummary, LineupPlayer, MatchDetail, MatchEventDto, MatchSummary, PersonRef, PlayerDetail, SquadResponse,
  StandingRow, StandingsResponse, TeamMatchStats, TeamRef,
} from '@platzifc/types';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { aroundOwnClub, playerName } from './mappers';
import { competitionSlug, matchSlug, parseMatchSlug, seasonNameFromSlug, seasonSlug } from './slugs';
import type { SportsReader } from './sports-reader';

const POSITION_ORDER = { goalkeeper: 0, defender: 1, midfielder: 2, forward: 3 } as const;
const isoDate = (d: Date | null): string | null => (d ? d.toISOString().slice(0, 10) : null);
const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

const teamSelect = { id: true, slug: true, name: true, short_name: true, crest_url: true, is_own_club: true } as const;
const summaryInclude = {
  home_team: { select: teamSelect },
  away_team: { select: teamSelect },
  venues: { select: { name: true } },
  competitions: { select: { name: true, short_name: true } },
  seasons: { select: { name: true } },
} satisfies Prisma.matchesInclude;
type SummaryRow = Prisma.matchesGetPayload<{ include: typeof summaryInclude }>;
type TeamRow = { slug: string; name: string; short_name: string | null; crest_url: string | null; is_own_club: boolean };

const teamRef = (t: TeamRow): TeamRef => ({
  slug: t.slug, name: t.name, shortName: t.short_name ?? t.name, crestUrl: t.crest_url, isOwnClub: t.is_own_club,
});
const competitionRef = (c: { name: string; short_name: string | null }): CompetitionRef => ({
  slug: competitionSlug(c.short_name ?? c.name), name: c.name,
});
const person = (p: { slug: string; known_as: string | null; first_name: string; last_name: string } | null): PersonRef | null =>
  p ? { slug: p.slug, name: playerName(p) } : null;

function summary(m: SummaryRow): MatchSummary {
  return {
    seasonSlug: seasonSlug(m.seasons.name),
    slug: matchSlug(m.home_team.slug, m.away_team.slug, m.kickoff_at),
    competition: competitionRef(m.competitions),
    round: m.round,
    kickoffAt: m.kickoff_at.toISOString(),
    status: m.status,
    home: teamRef(m.home_team),
    away: teamRef(m.away_team),
    homeScore: m.home_score,
    awayScore: m.away_score,
    venueName: m.venues?.name ?? null,
  };
}

/** Lecturas con Prisma. La temporada es siempre la `is_current` de la liga. */
@Injectable()
export class PrismaSportsReader implements SportsReader {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  private async context() {
    const [season, own] = await Promise.all([
      this.prisma.seasons.findFirst({ where: { is_current: true, competitions: { type: 'league' } }, include: { competitions: true } }),
      this.prisma.teams.findFirst({ where: { is_own_club: true, squad: 'first_team' }, select: teamSelect }),
    ]);
    return season && own ? { season, own } : null;
  }

  async getSquad(): Promise<SquadResponse | null> {
    const ctx = await this.context();
    if (!ctx) return null;
    const [members, staff, injuries] = await Promise.all([
      this.prisma.squad_memberships.findMany({
        where: { team_id: ctx.own.id, season_id: ctx.season.id, status: 'active' },
        include: { players: true },
      }),
      this.prisma.staff.findMany({ where: { team_id: ctx.own.id }, orderBy: { created_at: 'asc' } }),
      this.prisma.injuries.findMany({
        where: { resolved_on: null, players: { squad_memberships: { some: { team_id: ctx.own.id, season_id: ctx.season.id } } } },
        include: { players: true },
      }),
    ]);
    const players = members
      .map((m) => ({
        slug: m.players.slug,
        name: playerName(m.players),
        shirtNumber: m.shirt_number,
        position: m.players.position,
        nationalityCode: m.players.nationality_code,
        photoUrl: m.players.photo_url,
      }))
      .sort((a, b) => (POSITION_ORDER[a.position ?? 'forward'] - POSITION_ORDER[b.position ?? 'forward']) || ((a.shirtNumber ?? 99) - (b.shirtNumber ?? 99)));
    return {
      team: teamRef(ctx.own),
      seasonSlug: seasonSlug(ctx.season.name),
      players,
      staff: staff.map((s) => ({ fullName: s.full_name, role: s.role })),
      injured: injuries.map((i) => ({ player: person(i.players)!, description: i.description, expectedReturnOn: isoDate(i.expected_return_on) })),
    };
  }

  async getPlayer(slug: string): Promise<PlayerDetail | null> {
    const ctx = await this.context();
    if (!ctx) return null;
    const membership = await this.prisma.squad_memberships.findFirst({
      where: { team_id: ctx.own.id, season_id: ctx.season.id, players: { slug } },
      include: { players: true },
    });
    if (!membership) return null;
    const p = membership.players;
    const inSeason = { matches: { season_id: ctx.season.id, status: 'finished' as const } };
    const [starts, subsIn, goals, yellows, reds] = await Promise.all([
      this.prisma.lineups.count({ where: { player_id: p.id, is_starter: true, ...inSeason } }),
      this.prisma.match_events.count({ where: { player_id: p.id, type: 'substitution', ...inSeason } }),
      this.prisma.match_events.count({ where: { player_id: p.id, type: { in: ['goal', 'penalty_goal'] }, ...inSeason } }),
      this.prisma.match_events.count({ where: { player_id: p.id, type: 'yellow_card', ...inSeason } }),
      this.prisma.match_events.count({ where: { player_id: p.id, type: 'red_card', ...inSeason } }),
    ]);
    return {
      slug: p.slug,
      name: playerName(p),
      shirtNumber: membership.shirt_number,
      position: p.position,
      nationalityCode: p.nationality_code,
      photoUrl: p.photo_url,
      firstName: p.first_name,
      lastName: p.last_name,
      birthDate: isoDate(p.birth_date),
      heightCm: p.height_cm,
      weightKg: p.weight_kg,
      preferredFoot: p.preferred_foot,
      season: { appearances: starts + subsIn, starts, goals, yellowCards: yellows, redCards: reds },
    };
  }

  async listOwnMatches(status: 'scheduled' | 'finished'): Promise<MatchSummary[]> {
    const ctx = await this.context();
    if (!ctx) return [];
    const rows = await this.prisma.matches.findMany({
      where: { season_id: ctx.season.id, status, OR: [{ home_team_id: ctx.own.id }, { away_team_id: ctx.own.id }] },
      include: summaryInclude,
      orderBy: { kickoff_at: status === 'scheduled' ? 'asc' : 'desc' },
    });
    return rows.map(summary);
  }

  async getMatch(seasonSlugParam: string, slug: string): Promise<MatchDetail | null> {
    const parsed = parseMatchSlug(slug);
    if (!parsed) return null;
    const m = await this.prisma.matches.findFirst({
      where: {
        seasons: { name: seasonNameFromSlug(seasonSlugParam) },
        home_team: { slug: parsed.homeSlug },
        away_team: { slug: parsed.awaySlug },
      },
      include: {
        ...summaryInclude,
        match_events: { include: { player: true, related_player: true }, orderBy: [{ minute: 'asc' }, { extra_minute: 'asc' }] },
        lineups: { include: { players: true }, orderBy: [{ is_starter: 'desc' }, { grid_position: 'asc' }, { shirt_number: 'asc' }] },
        match_team_stats: true,
      },
    });
    if (!m || matchSlug(m.home_team.slug, m.away_team.slug, m.kickoff_at) !== slug) return null;
    const side = (teamId: string | null): 'home' | 'away' => (teamId === m.home_team_id ? 'home' : 'away');
    const events: MatchEventDto[] = m.match_events.map((e) => ({
      minute: e.minute,
      extraMinute: e.extra_minute,
      type: e.type,
      side: side(e.team_id),
      player: person(e.player),
      relatedPlayer: person(e.related_player),
    }));
    const lineup = (teamId: string): LineupPlayer[] =>
      m.lineups
        .filter((l) => l.team_id === teamId)
        .map((l) => ({ player: person(l.players)!, shirtNumber: l.shirt_number, positionLabel: l.position_label, isStarter: l.is_starter, isCaptain: l.is_captain }));
    const stats = (teamId: string): TeamMatchStats | null => {
      const s = m.match_team_stats.find((x) => x.team_id === teamId);
      return s
        ? { formation: s.formation, possessionPct: num(s.possession_pct), shots: s.shots, shotsOnTarget: s.shots_on_target, corners: s.corners, fouls: s.fouls, offsides: s.offsides }
        : null;
    };
    return {
      ...summary(m),
      referee: m.referee,
      attendance: m.attendance,
      events,
      lineups: { home: lineup(m.home_team_id), away: lineup(m.away_team_id) },
      stats: { home: stats(m.home_team_id), away: stats(m.away_team_id) },
    };
  }

  async getStandings(slug: string): Promise<StandingsResponse | null> {
    const seasons = await this.prisma.seasons.findMany({ where: { is_current: true }, include: { competitions: true } });
    const season = seasons.find((s) => competitionSlug(s.competitions.short_name ?? s.competitions.name) === slug);
    if (!season) return null;
    const rows = await this.prisma.standings.findMany({
      where: { season_id: season.id, group_name: '' },
      include: { teams: { select: teamSelect } },
      orderBy: { position: 'asc' },
    });
    return {
      competition: competitionRef(season.competitions),
      seasonSlug: seasonSlug(season.name),
      rows: rows.map((r): StandingRow => ({
        position: r.position, team: teamRef(r.teams), played: r.played, won: r.won, drawn: r.drawn, lost: r.lost,
        goalsFor: r.goals_for, goalsAgainst: r.goals_against, goalDiff: r.goal_diff ?? r.goals_for - r.goals_against,
        points: r.points, form: r.form,
      })),
    };
  }

  async getHomeSummary(): Promise<HomeSummary> {
    const ctx = await this.context();
    if (!ctx) return { nextMatch: null, lastMatch: null, standings: null };
    const own = { season_id: ctx.season.id, OR: [{ home_team_id: ctx.own.id }, { away_team_id: ctx.own.id }] };
    const [next, last, table] = await Promise.all([
      this.prisma.matches.findFirst({ where: { ...own, status: 'scheduled' }, include: summaryInclude, orderBy: { kickoff_at: 'asc' } }),
      this.prisma.matches.findFirst({ where: { ...own, status: 'finished' }, include: summaryInclude, orderBy: { kickoff_at: 'desc' } }),
      this.getStandings(competitionSlug(ctx.season.competitions.short_name ?? ctx.season.competitions.name)),
    ]);
    return {
      nextMatch: next ? summary(next) : null,
      lastMatch: last ? summary(last) : null,
      standings: table ? { ...table, rows: aroundOwnClub(table.rows) } : null,
    };
  }
}
