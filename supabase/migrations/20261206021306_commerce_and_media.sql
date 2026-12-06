create type commerce.product_type as enum ('match','season_ticket','tour','museum');
create type commerce.order_status as enum ('pending','paid','cancelled','refunded');
create type commerce.ticket_status as enum ('valid','transferred','resold','used','cancelled');
create type commerce.season_ticket_status as enum ('active','pending_renewal','renewed','cancelled');
create type commerce.release_type as enum ('transfer','resale');
create type commerce.release_status as enum ('pending','completed','cancelled');
create type commerce.subscription_plan as enum ('monthly','annual');
create type commerce.subscription_status as enum ('trialing','active','past_due','cancelled');
create type media.access_level as enum ('free','registered','member','premium');
create type media.stream_status as enum ('scheduled','live','finished','cancelled');

create table commerce.shop_customers (
  user_id uuid primary key references fans.profiles(id),
  shopify_customer_id text not null unique,
  linked_at timestamptz not null default now()
);

create table commerce.ticket_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references fans.profiles(id),
  provider_order_id text not null unique,
  product_type commerce.product_type not null,
  match_id uuid references sports.matches(id),
  status commerce.order_status not null default 'pending',
  total_cents integer not null check (total_cents >= 0),
  currency char(3) not null default 'EUR',
  purchased_at timestamptz
);
create index on commerce.ticket_orders (user_id);
create index on commerce.ticket_orders (match_id);

create table commerce.tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references commerce.ticket_orders(id),
  user_id uuid not null references fans.profiles(id),
  match_id uuid references sports.matches(id),
  sector text,
  "row" text,
  seat text,
  barcode_hash text,
  wallet_pass_url text,
  status commerce.ticket_status not null default 'valid'
);
create index on commerce.tickets (order_id);
create index on commerce.tickets (user_id);
create index on commerce.tickets (match_id);

create table commerce.season_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references fans.profiles(id),
  season_id uuid not null references sports.seasons(id),
  provider_ref text not null unique,
  type text,
  sector text,
  "row" text,
  seat text,
  status commerce.season_ticket_status not null default 'active',
  renewal_deadline date
);
create index on commerce.season_tickets (user_id);
create index on commerce.season_tickets (season_id);

create table commerce.seat_releases (
  id uuid primary key default gen_random_uuid(),
  season_ticket_id uuid not null references commerce.season_tickets(id),
  match_id uuid not null references sports.matches(id),
  type commerce.release_type not null,
  to_email extensions.citext,
  to_user_id uuid references fans.profiles(id),
  status commerce.release_status not null default 'pending'
);
create index on commerce.seat_releases (season_ticket_id);
create index on commerce.seat_releases (match_id);
create index on commerce.seat_releases (to_user_id);

create table commerce.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references fans.profiles(id),
  plan commerce.subscription_plan not null,
  status commerce.subscription_status not null,
  adyen_recurring_ref text,
  current_period_end timestamptz,
  cancelled_at timestamptz
);
create index on commerce.subscriptions (user_id);

create table media.videos (
  id uuid primary key default gen_random_uuid(),
  mux_asset_id text not null unique,
  mux_playback_id text,
  sanity_id text,
  match_id uuid references sports.matches(id) on delete set null,
  access_level media.access_level not null default 'free',
  duration_s integer check (duration_s >= 0),
  published_at timestamptz
);
create index on media.videos (match_id);

create table media.live_streams (
  id uuid primary key default gen_random_uuid(),
  mux_live_stream_id text not null unique,
  match_id uuid references sports.matches(id),
  access_level media.access_level not null default 'premium',
  starts_at timestamptz,
  status media.stream_status not null default 'scheduled'
);
create index on media.live_streams (match_id);

create table media.watch_progress (
  user_id uuid not null references fans.profiles(id) on delete cascade,
  video_id uuid not null references media.videos(id) on delete cascade,
  position_s integer not null default 0 check (position_s >= 0),
  completed boolean not null default false,
  primary key (user_id, video_id)
);
create index on media.watch_progress (video_id);

do $$
declare r record;
begin
  for r in select schemaname s, tablename t from pg_tables where schemaname in ('commerce','media') loop
    execute format('alter table %I.%I add column created_at timestamptz not null default now(), add column updated_at timestamptz not null default now()', r.s, r.t);
    execute format('create trigger set_updated_at before update on %I.%I for each row execute function ops.set_updated_at()', r.s, r.t);
    execute format('alter table %I.%I enable row level security', r.s, r.t);
  end loop;
end $$;

grant select on all tables in schema commerce to authenticated;
do $$
declare t text;
begin
  foreach t in array array['shop_customers','ticket_orders','tickets','season_tickets','subscriptions'] loop
    execute format('create policy "filas propias: lectura" on commerce.%I for select to authenticated using (user_id = (select fans.current_profile_id()))', t);
  end loop;
end $$;
create policy "filas propias: lectura" on commerce.seat_releases for select to authenticated
  using (exists (select 1 from commerce.season_tickets st
                 where st.id = season_ticket_id and st.user_id = (select fans.current_profile_id())));

grant select on media.videos, media.live_streams to anon, authenticated;
create policy "lectura pública" on media.videos for select to anon, authenticated using (true);
create policy "lectura pública" on media.live_streams for select to anon, authenticated using (true);

grant select, insert, update, delete on media.watch_progress to authenticated;
create policy "filas propias" on media.watch_progress for all to authenticated
  using (user_id = (select fans.current_profile_id()))
  with check (user_id = (select fans.current_profile_id()));