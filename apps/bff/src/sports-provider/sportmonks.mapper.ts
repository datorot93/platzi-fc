import type {
  DomainCommand, MatchEventType, MatchInput, PlayerPosition, SeasonKey,
} from '../ingestion/domain';
import type { CompetitionPayload, FixturePayload, ProviderEvent, SquadPayload, TeamPayload } from './sports-provider';
import type { SmCoach, SmEventType, SmInjury, SmPlayer, SmPosition, SmSeason } from './sportmonks.types';

const POSITIONS: Record<SmPosition, PlayerPosition> = {
  Goalkeeper: 'goalkeeper',
  Defender: 'defender',
  Midfielder: 'midfielder',
  Attacker: 'forward',
};

const EVENT_TYPES: Record<SmEventType, MatchEventType> = {
  goal: 'goal',
  owngoal: 'own_goal',
  penalty: 'penalty_goal',
  missed_penalty: 'penalty_missed',
  yellowcard: 'yellow_card',
  redcard: 'red_card',
  substitution: 'substitution',
};

const seasonKey = (s: SmSeason): SeasonKey => ({ competitionProviderId: s.league_id, seasonName: s.name });

function match(f: FixturePayload): MatchInput {
  return {
    providerId: f.id,
    season: seasonKey(f.season),
    round: String(f.round),
    homeTeamProviderId: f.home_team_id,
    awayTeamProviderId: f.away_team_id,
    venueProviderId: f.venue_id,
    kickoffAt: f.starting_at,
    status: f.state === 'FT' ? 'finished' : 'scheduled',
  };
}

/** Traduce un evento con forma de Sportmonks al comando del dominio. */
export function toDomain(event: ProviderEvent): DomainCommand {
  switch (event.type) {
    case 'competition.upserted': {
      const { league, season } = event.payload as CompetitionPayload;
      return {
        kind: 'competitionSeason',
        input: {
          providerId: league.id,
          name: league.name,
          shortName: league.short_code,
          type: league.type,
          countryCode: league.country_code,
          logoUrl: league.image_path,
          season: { name: season.name, startsOn: season.starting_at, endsOn: season.ending_at, isCurrent: season.is_current },
        },
      };
    }
    case 'team.upserted': {
      const { team, venue } = event.payload as TeamPayload;
      return {
        kind: 'team',
        input: {
          providerId: team.id,
          name: team.name,
          shortName: team.short_code,
          slug: team.slug,
          crestUrl: team.image_path,
          isOwnClub: team.is_own_club,
          venue: {
            providerId: venue.id,
            name: venue.name,
            city: venue.city_name,
            capacity: venue.capacity,
            location: { lat: venue.latitude, lng: venue.longitude },
          },
        },
      };
    }
    case 'player.upserted': {
      const p = event.payload as SmPlayer;
      return {
        kind: 'player',
        input: {
          providerId: p.id,
          slug: p.slug,
          firstName: p.firstname,
          lastName: p.lastname,
          knownAs: p.display_name,
          birthDate: p.date_of_birth,
          nationalityCode: p.nationality_code,
          heightCm: p.height,
          weightKg: p.weight,
          preferredFoot: p.preferred_foot,
          position: POSITIONS[p.position],
          photoUrl: p.image_path,
        },
      };
    }
    case 'squad.upserted': {
      const s = event.payload as SquadPayload;
      return {
        kind: 'squad',
        input: {
          teamProviderId: s.team_id,
          season: seasonKey(s.season),
          members: s.entries.map((e) => ({ providerId: e.id, playerProviderId: e.player_id, shirtNumber: e.jersey_number })),
        },
      };
    }
    case 'staff.upserted': {
      const c = event.payload as SmCoach;
      return { kind: 'staff', input: { providerId: c.id, teamProviderId: c.team_id, fullName: c.name, role: c.role, since: c.since } };
    }
    case 'injury.upserted': {
      const i = event.payload as SmInjury;
      return {
        kind: 'injury',
        input: {
          providerId: i.id,
          playerProviderId: i.player_id,
          description: i.reason,
          startedOn: i.start_date,
          expectedReturnOn: i.expected_return,
          resolvedOn: i.end_date,
        },
      };
    }
    case 'match.upserted':
      return { kind: 'match', input: match(event.payload as FixturePayload) };
    case 'match.finished': {
      const f = event.payload as FixturePayload;
      return {
        kind: 'matchResult',
        input: {
          matchProviderId: f.id,
          homeScore: f.scores?.home ?? 0,
          awayScore: f.scores?.away ?? 0,
          attendance: f.attendance,
          referee: f.referee,
          events: f.events.map((e) => ({
            providerEventId: e.id,
            period: e.period,
            minute: e.minute,
            extraMinute: e.extra_minute,
            type: EVENT_TYPES[e.type],
            teamProviderId: e.team_id,
            playerProviderId: e.player_id,
            relatedPlayerProviderId: e.related_player_id,
          })),
          lineups: f.lineups.map((l) => ({
            playerProviderId: l.player_id,
            teamProviderId: l.team_id,
            isStarter: l.type === 'starter',
            positionLabel: l.position,
            shirtNumber: l.jersey_number,
            gridPosition: l.formation_position,
            isCaptain: l.captain,
          })),
          teamStats: f.statistics.map((s) => ({
            teamProviderId: s.team_id,
            formation: s.formation,
            possessionPct: s.possession,
            shots: s.shots_total,
            shotsOnTarget: s.shots_on_target,
            corners: s.corners,
            fouls: s.fouls,
            offsides: s.offsides,
          })),
        },
      };
    }
    default:
      throw new Error(`unsupported event type: ${String((event as { type: unknown }).type)}`);
  }
}
