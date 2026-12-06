create type sports.competition_type as enum ('league','cup','international','friendly');
create type sports.squad_type as enum ('first_team','women','b_team','academy');
create type sports.preferred_foot as enum ('left','right','both');
create type sports.player_position as enum ('goalkeeper','defender','midfielder','forward');
create type sports.membership_status as enum ('active','loaned_out','left');
create type sports.match_status as enum ('scheduled','live','half_time','finished','postponed','cancelled');
create type sports.match_event_type as enum ('goal','own_goal','penalty_goal','penalty_missed','yellow_card','red_card','substitution','var');
create type sports.shot_outcome as enum ('goal','saved','off_target','blocked','post');

create table sports.competitions (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  name text not null,
  short_name text,
  type sports.competition_type not null,
  country_code char(2),
  logo_url text
);

create table sports.seasons (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references sports.competitions(id),
  name text not null,
  starts_on date not null,
  ends_on date not null,
  is_current boolean not null default false,
  unique (competition_id, name),
  check (ends_on >= starts_on)
);
create unique index seasons_one_current on sports.seasons (competition_id) where is_current;

create table sports.teams (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  name text not null,
  short_name text,
  slug text not null unique,
  crest_url text,
  is_own_club boolean not null default false,
  squad sports.squad_type
);

create table sports.venues (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  name text not null,
  city text,
  capacity integer check (capacity >= 0),
  location extensions.geography(Point, 4326)
);

create table sports.players (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  slug text not null unique,
  first_name text not null,
  last_name text not null,
  known_as text,
  birth_date date,
  nationality_code char(2),
  height_cm smallint,
  weight_kg smallint,
  preferred_foot sports.preferred_foot,
  position sports.player_position,
  photo_url text,
  sanity_id text
);

create table sports.staff (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references sports.teams(id),
  full_name text not null,
  role text not null,
  photo_url text,
  since date
);
create index on sports.staff (team_id);

create table sports.squad_memberships (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references sports.players(id),
  team_id uuid not null references sports.teams(id),
  season_id uuid not null references sports.seasons(id),
  shirt_number smallint,
  status sports.membership_status not null default 'active',
  joined_on date,
  left_on date
);
create unique index squad_active_shirt on sports.squad_memberships (team_id, season_id, shirt_number) where status = 'active';
create index on sports.squad_memberships (player_id);
create index on sports.squad_memberships (team_id);
create index on sports.squad_memberships (season_id);

create table sports.injuries (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references sports.players(id),
  description text not null,
  started_on date not null,
  expected_return_on date,
  resolved_on date
);
create index on sports.injuries (player_id);

create table sports.matches (
  id uuid primary key default gen_random_uuid(),
  provider_id text unique,
  competition_id uuid not null references sports.competitions(id),
  season_id uuid not null references sports.seasons(id),
  round text,
  home_team_id uuid not null references sports.teams(id),
  away_team_id uuid not null references sports.teams(id),
  venue_id uuid references sports.venues(id),
  kickoff_at timestamptz not null,
  status sports.match_status not null default 'scheduled',
  minute smallint,
  home_score smallint,
  away_score smallint,
  home_penalties smallint,
  away_penalties smallint,
  attendance integer,
  referee text,
  sanity_preview_id text,
  sanity_report_id text,
  ticketing_event_id text,
  tickets_on_sale_at timestamptz,
  check (home_team_id <> away_team_id)
);
create index on sports.matches (kickoff_at);
create index on sports.matches (season_id, status);
create index on sports.matches (competition_id);
create index on sports.matches (home_team_id);
create index on sports.matches (away_team_id);
create index on sports.matches (venue_id);

create table sports.match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references sports.matches(id) on delete cascade,
  provider_event_id text unique,
  period smallint,
  minute smallint not null,
  extra_minute smallint,
  type sports.match_event_type not null,
  team_id uuid references sports.teams(id),
  player_id uuid references sports.players(id),
  related_player_id uuid references sports.players(id),
  detail jsonb
);
create index on sports.match_events (match_id, minute);
create index on sports.match_events (team_id);
create index on sports.match_events (player_id);
create index on sports.match_events (related_player_id);

create table sports.lineups (
  match_id uuid not null references sports.matches(id) on delete cascade,
  player_id uuid not null references sports.players(id),
  team_id uuid not null references sports.teams(id),
  is_starter boolean not null default false,
  position_label text,
  shirt_number smallint,
  grid_position text,
  is_captain boolean not null default false,
  primary key (match_id, player_id)
);
create index on sports.lineups (player_id);
create index on sports.lineups (team_id);

create table sports.match_team_stats (
  match_id uuid not null references sports.matches(id) on delete cascade,
  team_id uuid not null references sports.teams(id),
  formation text,
  possession_pct numeric(5,2) check (possession_pct between 0 and 100),
  shots smallint,
  shots_on_target smallint,
  corners smallint,
  fouls smallint,
  offsides smallint,
  extra jsonb,
  primary key (match_id, team_id)
);
create index on sports.match_team_stats (team_id);

create table sports.standings (
  season_id uuid not null references sports.seasons(id),
  group_name text not null default '',
  team_id uuid not null references sports.teams(id),
  position smallint not null,
  played smallint not null default 0,
  won smallint not null default 0,
  drawn smallint not null default 0,
  lost smallint not null default 0,
  goals_for smallint not null default 0,
  goals_against smallint not null default 0,
  goal_diff smallint generated always as (goals_for - goals_against) stored,
  points smallint not null default 0,
  form text,
  primary key (season_id, group_name, team_id)
);
create index on sports.standings (team_id);

create table sports.player_match_stats (
  match_id uuid not null references sports.matches(id) on delete cascade,
  player_id uuid not null references sports.players(id),
  team_id uuid not null references sports.teams(id),
  minutes_played smallint not null default 0,
  goals smallint not null default 0,
  assists smallint not null default 0,
  shots smallint not null default 0,
  passes smallint not null default 0,
  pass_accuracy_pct numeric(5,2) check (pass_accuracy_pct between 0 and 100),
  tackles smallint not null default 0,
  rating numeric(4,2),
  xg numeric(5,3),
  extra jsonb,
  primary key (match_id, player_id)
);
create index on sports.player_match_stats (player_id);
create index on sports.player_match_stats (team_id);

create table sports.shots (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references sports.matches(id) on delete cascade,
  player_id uuid not null references sports.players(id),
  team_id uuid not null references sports.teams(id),
  minute smallint not null,
  x numeric(5,2) not null check (x between 0 and 100),
  y numeric(5,2) not null check (y between 0 and 100),
  xg numeric(5,3),
  outcome sports.shot_outcome not null,
  body_part text
);
create index on sports.shots (match_id);
create index on sports.shots (player_id);
create index on sports.shots (team_id);

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'sports' loop
    execute format('alter table sports.%I add column created_at timestamptz not null default now(), add column updated_at timestamptz not null default now()', t);
    execute format('create trigger set_updated_at before update on sports.%I for each row execute function ops.set_updated_at()', t);
    execute format('alter table sports.%I enable row level security', t);
    execute format('create policy "lectura pública" on sports.%I for select to anon, authenticated using (true)', t);
    execute format('grant select on sports.%I to anon, authenticated', t);
  end loop;
end $$;

create materialized view sports.player_season_stats as
select s.player_id, m.season_id,
  count(*) as matches_played,
  sum(s.minutes_played) as minutes_played,
  sum(s.goals) as goals,
  sum(s.assists) as assists,
  sum(s.shots) as shots,
  sum(s.passes) as passes,
  avg(s.pass_accuracy_pct) as pass_accuracy_pct,
  sum(s.tackles) as tackles,
  avg(s.rating) as rating,
  sum(s.xg) as xg
from sports.player_match_stats s
join sports.matches m on m.id = s.match_id
group by s.player_id, m.season_id;
create unique index on sports.player_season_stats (player_id, season_id);
grant select on sports.player_season_stats to anon, authenticated, service_role;

create function sports.refresh_player_season_stats() returns void
language plpgsql security definer set search_path = '' as $$
begin
  refresh materialized view concurrently sports.player_season_stats;
end $$;
revoke execute on function sports.refresh_player_season_stats() from public;
grant execute on function sports.refresh_player_season_stats() to service_role;

select cron.schedule('refresh-player-season-stats', '*/15 * * * *', 'select sports.refresh_player_season_stats()');