# Diseño: modelo de datos de Platzi FC en Supabase

**Intención:** crear en el proyecto `uwydcurwcekjirkattyl` el modelo del Anexo A de `plan-cc.md`.

**Objetivos:** esquemas `sports`, `fans`, `commerce`, `media`, `ops`; todas las tablas de A.3, `player_season_stats` (vista materializada) y `current_consents` (vista); enums, índices, triggers, extensiones, RLS y permisos (A.4), buckets y purga con `pg_cron`.

**No objetivos:** datos semilla, configurar Auth0, exponer esquemas en la Data API, Prisma, CI.

**Restricciones:** proyecto remoto sin tablas propias; sin CLI de Supabase (se usa MCP); convenciones de A.1.

## Enfoques
- **Todo el Anexo A (elegido):** modelo completo de una vez; R2/R3 pueden cambiar antes de usarse.
- Solo Sprint 0 y R1 (A.7): sigue el calendario, deja el resto pendiente.

## Cómo
Una migración por dominio, aplicada por MCP y copiada en `supabase/migrations/` con la versión registrada en remoto.

## Decisiones propias (el plan no las fija)
- `profiles.email` y `auth_sub` admiten `null` para anonimizar (A.5).
- `live_streams`: lectura pública. `shop_customers`, `subscriptions`, `season_tickets`, `seat_releases`: lectura de lo propio.
- La vista materializada no admite RLS: solo `select` para lectura.
- `current_consents` con `security_invoker`.
