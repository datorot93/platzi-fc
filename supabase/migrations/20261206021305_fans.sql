create type fans.locale as enum ('es','en');
create type fans.role as enum ('registered','member','premium','editor','admin');
create type fans.membership_type as enum ('adult','junior','senior','international');
create type fans.membership_status as enum ('pending','active','expired','cancelled');
create type fans.consent_purpose as enum ('terms','privacy','marketing_email','marketing_push','profiling','third_parties');
create type fans.consent_source as enum ('web','app','shop');
create type fans.notification_topic as enum ('goals','lineups','ticket_sales','news','shop');
create type fans.notification_channel as enum ('push','email');
create type fans.device_platform as enum ('web','ios','android');

create table fans.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_sub text unique,
  email extensions.citext unique,
  first_name text,
  last_name text,
  display_name text,
  birth_date date,
  country_code char(2),
  postal_code text,
  locale fans.locale not null default 'es',
  avatar_path text,
  favorite_player_id uuid references sports.players(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (deleted_at is not null or (auth_sub is not null and email is not null))
);
create index on fans.profiles (favorite_player_id);

create table fans.user_roles (
  user_id uuid not null references fans.profiles(id),
  role fans.role not null,
  source text,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table fans.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references fans.profiles(id),
  member_number text not null unique,
  type fans.membership_type not null,
  status fans.membership_status not null default 'pending',
  valid_from date,
  valid_to date,
  provider_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on fans.memberships (user_id);

create table fans.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references fans.profiles(id),
  purpose fans.consent_purpose not null,
  granted boolean not null,
  policy_version text not null,
  source fans.consent_source not null,
  ip_hash text,
  created_at timestamptz not null default clock_timestamp()
);
create index on fans.consents (user_id, purpose, created_at desc);

create table fans.notification_preferences (
  user_id uuid not null references fans.profiles(id) on delete cascade,
  topic fans.notification_topic not null,
  channel fans.notification_channel not null,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, topic, channel)
);

create table fans.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references fans.profiles(id) on delete cascade,
  onesignal_subscription_id text not null unique,
  platform fans.device_platform not null,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on fans.devices (user_id);

create table fans.supporter_clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  city text,
  country_code char(2),
  location extensions.geography(Point, 4326),
  founded_year smallint,
  contact_email extensions.citext,
  website text,
  logo_path text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on fans.supporter_clubs using gist (location);

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'fans' loop
    execute format('alter table fans.%I enable row level security', t);
    if t <> 'consents' then
      execute format('create trigger set_updated_at before update on fans.%I for each row execute function ops.set_updated_at()', t);
    end if;
  end loop;
end $$;

create function fans.current_profile_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from fans.profiles where auth_sub = (auth.jwt() ->> 'sub')
$$;
revoke execute on function fans.current_profile_id() from public;
grant execute on function fans.current_profile_id() to authenticated, service_role;

create function fans.forbid_consent_changes() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'fans.consents es de solo inserción';
end $$;
create trigger consents_append_only before update or delete on fans.consents
  for each row execute function fans.forbid_consent_changes();
create trigger consents_no_truncate before truncate on fans.consents
  for each statement execute function fans.forbid_consent_changes();

create view fans.current_consents with (security_invoker = true) as
  select distinct on (user_id, purpose) *
  from fans.consents
  order by user_id, purpose, created_at desc;

grant select on fans.profiles to authenticated;
grant update (first_name, last_name, display_name, birth_date, country_code, postal_code, locale, avatar_path, favorite_player_id) on fans.profiles to authenticated;
create policy "perfil propio: lectura" on fans.profiles for select to authenticated
  using (id = (select fans.current_profile_id()));
create policy "perfil propio: edición" on fans.profiles for update to authenticated
  using (id = (select fans.current_profile_id()))
  with check (id = (select fans.current_profile_id()));

grant select, insert, update, delete on fans.notification_preferences, fans.devices to authenticated;
create policy "filas propias" on fans.notification_preferences for all to authenticated
  using (user_id = (select fans.current_profile_id()))
  with check (user_id = (select fans.current_profile_id()));
create policy "filas propias" on fans.devices for all to authenticated
  using (user_id = (select fans.current_profile_id()))
  with check (user_id = (select fans.current_profile_id()));

grant select on fans.consents, fans.current_consents to authenticated;
grant insert (user_id, purpose, granted, policy_version, source, ip_hash) on fans.consents to authenticated;
grant select on fans.current_consents to service_role;
create policy "consentimientos propios: lectura" on fans.consents for select to authenticated
  using (user_id = (select fans.current_profile_id()));
create policy "consentimientos propios: alta" on fans.consents for insert to authenticated
  with check (user_id = (select fans.current_profile_id()));

grant select on fans.user_roles, fans.memberships to authenticated;
create policy "filas propias: lectura" on fans.user_roles for select to authenticated
  using (user_id = (select fans.current_profile_id()));
create policy "filas propias: lectura" on fans.memberships for select to authenticated
  using (user_id = (select fans.current_profile_id()));

grant select on fans.supporter_clubs to anon, authenticated;
create policy "lectura pública" on fans.supporter_clubs for select to anon, authenticated using (true);