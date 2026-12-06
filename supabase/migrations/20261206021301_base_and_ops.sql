create extension if not exists postgis with schema extensions;
create extension if not exists citext with schema extensions;
create extension if not exists pg_stat_statements with schema extensions;
create extension if not exists pg_cron;

create schema sports;
create schema fans;
create schema commerce;
create schema media;
create schema ops;

grant usage on schema sports, media, fans to anon, authenticated, service_role;
grant usage on schema commerce to authenticated, service_role;
grant usage on schema ops to service_role;

alter default privileges in schema sports, fans, commerce, media, ops grant all on tables to service_role;
alter default privileges in schema sports, fans, commerce, media, ops grant all on sequences to service_role;

create function ops.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create type ops.webhook_source as enum ('sports','ticketing','shopify','mux','adyen','sanity');
create type ops.webhook_status as enum ('pending','processing','processed','failed');

create table ops.webhook_inbox (
  id uuid primary key default gen_random_uuid(),
  source ops.webhook_source not null,
  event_type text not null,
  external_id text not null,
  payload jsonb not null,
  status ops.webhook_status not null default 'pending',
  attempts integer not null default 0,
  error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, external_id)
);
create index on ops.webhook_inbox (received_at);
create index on ops.webhook_inbox (status, received_at);

create table ops.redirects (
  from_path text primary key,
  to_path text not null,
  status_code smallint not null default 301 check (status_code in (301,302)),
  hits bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table ops.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  diff jsonb,
  created_at timestamptz not null default now()
);
create index on ops.audit_log (entity, entity_id);
create index on ops.audit_log (actor_id);

create trigger set_updated_at before update on ops.webhook_inbox for each row execute function ops.set_updated_at();
create trigger set_updated_at before update on ops.redirects for each row execute function ops.set_updated_at();

alter table ops.webhook_inbox enable row level security;
alter table ops.redirects enable row level security;
alter table ops.audit_log enable row level security;

select cron.schedule('purge-webhook-inbox', '0 3 * * *',
  $$delete from ops.webhook_inbox where received_at < now() - interval '90 days'$$);