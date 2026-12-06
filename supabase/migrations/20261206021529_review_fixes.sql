alter table sports.staff add column provider_id text unique;
alter table sports.injuries add column provider_id text unique;
alter table sports.squad_memberships add column provider_id text unique;
alter table sports.shots add column provider_id text unique;
alter table commerce.tickets add column provider_id text unique;
alter table commerce.subscriptions add column provider_id text unique;

create unique index seat_releases_one_active on commerce.seat_releases (season_ticket_id, match_id) where status <> 'cancelled';

alter table fans.profiles add constraint profiles_avatar_own_folder
  check (avatar_path is null or (starts_with(avatar_path, id::text || '/') and position('..' in avatar_path) = 0));