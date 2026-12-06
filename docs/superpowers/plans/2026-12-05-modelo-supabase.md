# Modelo de datos en Supabase: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** crear todo el Anexo A de `plan-cc.md` en el proyecto `uwydcurwcekjirkattyl`.

**Architecture:** una migración SQL por dominio, aplicada con `mcp__supabase__apply_migration` y copiada en `supabase/migrations/<version>_<name>.sql` con la versión que devuelve `list_migrations`. Cada tarea se verifica con SQL contra la base.

**Tech Stack:** Supabase (Postgres 17), PostGIS, citext, pg_cron.

**Spec:** `docs/superpowers/specs/2026-12-05-modelo-supabase-design.md`. Las columnas de cada tabla son las de `plan-cc.md` A.3.

## Global Constraints
- PK `uuid default gen_random_uuid()`, salvo las PK compuestas o naturales de A.3.
- `provider_id text unique` en toda entidad de proveedor.
- Toda tabla lleva `created_at` y `updated_at timestamptz not null default now()` con trigger `set_updated_at` (excepción: `consents` y `audit_log`, solo `created_at`).
- snake_case en inglés; estados y listas cerradas de A.3 como enums en su esquema; `jsonb` solo para payloads variables.
- Importes `integer` en céntimos con `currency char(3)`.
- RLS activado en todas las tablas, en la misma migración que las crea.
- Índice en toda FK que no quede cubierta por una PK o un unique.
- Extensiones en el esquema `extensions` (pg_cron en el suyo).
- Funciones con `set search_path = ''`.
- Nunca datos de tarjeta. Sin datos semilla. Sin commits salvo que se pidan.

## Grants (A.4)
- `usage` de los esquemas `sports`, `media`, `fans`: `anon`, `authenticated`, `service_role`; `commerce`: `authenticated`, `service_role`; `ops`: `service_role`.
- `service_role`: todo en los cinco esquemas, incluidas secuencias.
- `anon` y `authenticated`: solo los privilegios que su política permite.

## Review Focus
- Un usuario lee o edita filas de otro: debe ver 0 filas.
- Un usuario modifica o borra un consentimiento, o inserta uno a nombre de otro: error.
- Un usuario se concede un rol o cambia `auth_sub` de su perfil: error (`update` por columnas en `profiles`, sin `auth_sub`, `email`, `deleted_at`).
- Un `anon` lee un vídeo no publicado: `media.videos` es lectura pública según A.4 (incluye `mux_playback_id`); se deja así y se avisa en el informe final.
- Un webhook repetido: viola el unique `(source, external_id)`.

---

### Task 1: Base y `ops` (migración `base_and_ops`)
**Produces:** esquemas `sports, fans, commerce, media, ops`; `ops.set_updated_at() returns trigger`; tablas `ops.webhook_inbox, ops.redirects, ops.audit_log`.
- [ ] Extensiones `postgis`, `citext`, `pg_cron`, `pg_stat_statements`.
- [ ] Enums `ops.webhook_source` (A.3) y `ops.webhook_status` (`pending, processing, processed, failed`; decisión propia).
- [ ] Tablas; `unique (source, external_id)`; `redirects.status_code check in (301,302)`.
- [ ] Job `purge-webhook-inbox`, diario, borra `received_at < now() - interval '90 days'`.
- [ ] Verificar: 3 tablas con `relrowsecurity`; 1 fila en `cron.job`; insertar dos veces el mismo webhook en una transacción revertida falla.

### Task 2: `sports` (migración `sports`)
**Consumes:** `ops.set_updated_at()`.
**Produces:** las 15 tablas de A.3 y `sports.player_season_stats`; `sports.matches(id)`, `sports.players(id)`, `sports.seasons(id)`.
- [ ] Enums, tablas y FKs. `standings.group_name text not null default ''`; `goal_diff` generada.
- [ ] Índice único parcial `seasons(competition_id) where is_current`; único parcial `squad_memberships(team_id, season_id, shirt_number) where status='active'`; `matches(kickoff_at)`, `matches(season_id,status)`, `match_events(match_id,minute)`; `check (x between 0 and 100)` e igual para `y`.
- [ ] Vista materializada con índice único `(player_id, season_id)` y función `sports.refresh_player_season_stats()` solo para `service_role`; trigger no: `pg_cron` cada 15 min, `refresh ... concurrently` (el BFF puede llamarla al acabar el partido).
- [ ] Política "lectura pública" en las 15 tablas.
- [ ] Verificar: 15 tablas con RLS; con `set local role anon`, `select` funciona e `insert` falla.

### Task 3: `fans` (migración `fans`)
**Consumes:** `sports.players(id)`.
**Produces:** 7 tablas, `fans.current_profile_id() returns uuid` (SQL de A.4), `fans.current_consents`, `fans.profiles(id)`.
- [ ] Tablas; `supporter_clubs` con índice GiST en `location`; `current_consents` con `security_invoker`, última fila por `(user_id, purpose)`.
- [ ] Políticas de A.4 con `(select fans.current_profile_id())`; `consents` solo `select` e `insert`, más trigger que impide `update`/`delete` a todos los roles.
- [ ] `update` de `profiles` limitado a las columnas editables.
- [ ] Verificar los tres primeros puntos de Review Focus con dos perfiles y `set local request.jwt.claims`, dentro de una transacción revertida.

### Task 4: `commerce` y `media` (migración `commerce_and_media`)
**Consumes:** `fans.profiles(id)`, `fans.current_profile_id()`, `sports.matches(id)`, `sports.seasons(id)`.
**Produces:** 6 tablas `commerce`, 3 `media`.
- [ ] Enums y tablas; `videos.access_level` por defecto `free`.
- [ ] Lectura de lo propio en `commerce.*` (`seat_releases` a través de `season_tickets`); `watch_progress` leer y editar lo propio; `videos` y `live_streams` lectura pública.
- [ ] Verificar: 9 tablas con RLS; un usuario no ve pedidos ni abonos de otro (transacción revertida).

### Task 5: Storage y revisión final (migración `storage_buckets`)
**Consumes:** `fans.current_profile_id()`.
- [ ] Bucket `avatars` privado, ruta `<profile_id>/...`, políticas sobre `storage.objects` para lo propio; `supporter-clubs` público.
- [ ] Verificar: 34 tablas en los cinco esquemas, ninguna sin RLS; 2 buckets.
- [ ] `get_advisors` `security` y `performance`: corregir avisos de nuestros objetos o justificarlos.
- [ ] `list_migrations` coincide con `supabase/migrations/`; `generate_typescript_types` no es parte del alcance.
