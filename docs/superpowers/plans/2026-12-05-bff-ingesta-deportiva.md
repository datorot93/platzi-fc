# BFF, ingesta deportiva y primeras páginas con datos: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** crear `apps/bff` (NestJS) con un proveedor deportivo simulado, la ingesta idempotente `webhook → ops.webhook_inbox → sports.*` y una API `/v1`, y conectar 7 páginas del front a esa API.

**Architecture:**
- **Generación del proveedor:** un generador determinista produce una temporada ficticia con forma de Sportmonks (JSON subido al repo).
- **Adaptador:** `FixtureSportsProvider` la convierte en eventos con `external_id`.
- **Ingesta:** el comando `ingest:fixtures` firma cada evento y lo envía por HTTP al webhook del BFF.
- **Procesamiento:** `InboxService` registra el evento en la bandeja y lo aplica con un `SportsWriter`. El de producción usa Prisma; los tests usan uno en memoria.
- **Lectura:** el front lee solo de la API `/v1` del BFF, con `fetch` cacheado por tags, y muestra `DataUnavailable` si el BFF no responde.

**Tech Stack:**
- NestJS 12.6.3 (`@nestjs/core`, `common`, `platform-express`, `testing`, `cli`) y `@nestjs/swagger` 12.1.3.
- Prisma 7.10.1 (`prisma`, `@prisma/client` y `@prisma/adapter-pg`) con `pg` 8.23.1.
- `reflect-metadata` 0.2.2, `rxjs` 7.8.2 y `tsx` 4.23.15 para los scripts.
- Vitest 5.1.2.
- Next.js 16 y `packages/ui`, ya existentes.

**Spec:** `docs/superpowers/specs/2026-12-05-bff-ingesta-deportiva-design.md`

## Global Constraints

- **Rama:** `feat/bff-ingesta-deportiva`, ya creada desde `main`. Los commits van en español, con la línea `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Versiones exactas** en `package.json`, sin `^` ni `~`, y `pnpm-lock.yaml` en el commit.
  - Si una dependencia nueva provoca `ERR_PNPM_IGNORED_BUILDS`, se decide con `pnpm approve-builds`.
  - Se aprueban `prisma` y `@prisma/engines`, porque `db pull` necesita el motor de esquemas. Se deniegan los que ya traen binarios precompilados.
- **TypeScript 6.0.3 y ESLint 9.** El BFF es CommonJS (`"type": "commonjs"`) con `experimentalDecorators` y `emitDecoratorMetadata`, y se compila con `nest build`/`tsc`. Nunca con esbuild ni tsx: pierden los metadatos de inyección.
- **`@platzifc/types` en el BFF:** solo se importa con `import type`, porque el paquete exporta código TS fuente. Lo hace cumplir la regla `@typescript-eslint/consistent-type-imports`.
- **El front no habla con Supabase.** No se expone ningún esquema en la Data API.
- **Conexión del BFF:** solo por `DATABASE_URL`, que apunta a Supavisor en modo transacción, puerto 6543. Va en `apps/bff/.env`, que está en `.gitignore`, y existe un `apps/bff/.env.example`.
- **La CI pasa sin `DATABASE_URL`:**
  - `prisma generate` funciona sin URL;
  - las pruebas de integración se saltan solas;
  - los e2e usan un BFF mock.
- **Migraciones:** en SQL, aplicadas por MCP (`apply_migration`) y copiadas en `supabase/migrations/<version>_<name>.sql` con la versión que devuelve `list_migrations`.
- **Datos ficticios:** ningún club ni jugador real.
- **Fechas:**
  - Temporada `2026/27` (slug de URL `2026-27`), del 2026-08-15 al 2027-05-30, 20 equipos, 38 jornadas.
  - Corte: `kickoff_at < 2026-12-05T00:00:00+01:00` → `finished`; si no, `scheduled`.
  - Zona horaria de slugs y fechas: `Europe/Madrid`.
- **Identificadores:**
  - Slug de partido: `{slugLocal}-vs-{slugVisitante}-{aaaa-mm-dd}`.
  - Club propio: `Platzi FC`, con slug `platzi-fc`.
  - Competición: `Liga Nacional`, con `short_name` `Liga` y slug `liga`.
- **Desempate:** puntos desc → diferencia de goles desc → goles a favor desc → nombre asc.
- **Reenvíos:** solo se ignora un `(source, external_id)` con estado `processed`. Un evento `pending` o `failed` se reprocesa, con un máximo de 5 intentos (`attempts`).
- **Caché del front:**
  - `revalidate`: clasificación y partidos 60 s, plantilla y jugador 3600 s.
  - Cada página exporta `revalidate = 60`.
  - Tags: `standings`, `matches`, `squad`, `players`, `home`.
- **Accesibilidad:** WCAG 2.2 AA con axe en el e2e, reflow a 320 px y `packages/ui` sin next-intl. Los textos traducidos llegan por props.
- **Textos:** van en `apps/web/messages/{es,en}.json` con claves idénticas. El test de paridad ya existe.

## Review Focus

1. **Rutas cuyo segmento coincide con `[temporada]` sin serlo:** `/es/partidos/calendario/x` y `/es/partidos/abc/def` dan 404. La ruta específica `[temporada]/[partido]` valida `^\d{4}-\d{2}$` antes de llamar al BFF. (Task 11)
2. **Subpestañas del Match Center:** `/es/partidos/2026-27/{slug}/previa` sigue mostrando la página vacía (200). El catch-all aún la resuelve aunque exista la ruta específica del partido. (Task 11)
3. **Slug de jugador o de partido inexistente:** devuelve 404 y no `DataUnavailable` ni un 500. (Tasks 10 y 11)
4. **BFF caído:** la página responde 200 con `DataUnavailable`, que tiene `role="status"` y un texto traducido. (Task 9)
5. **Reenvío tras un fallo de dependencia:** un `player.upserted` que falló por no tener equipo se reprocesa al reenviarlo y queda `processed`. Al sexto intento ya no se llama al handler. (Task 5)

---

### Task 1: Esqueleto de `apps/bff` con Prisma

**Files:**
- Create: `apps/bff/package.json` (`@platzifc/bff`), `tsconfig.json`, `tsconfig.build.json`, `nest-cli.json`, `eslint.config.js`, `vitest.config.ts`, `.env.example`, `prisma.config.ts`, `prisma/schema.prisma`
- Create: `apps/bff/src/main.ts`, `src/app.module.ts`, `src/config/env.ts`, `src/prisma/prisma.service.ts`, `src/health/health.controller.ts`
- Test: `apps/bff/src/health/health.controller.test.ts`, `src/config/env.test.ts`
- Modify: `.gitignore` (añadir `apps/bff/src/generated/`), `pnpm-workspace.yaml` (`allowBuilds`)

**Interfaces:**
- Produces:
  - `loadEnv(source = process.env): Env` con `{ databaseUrl?: string; port: number /*4000*/; webhookSecret: string; webUrl?: string; revalidateSecret?: string }`. Lanza `Error('WEBHOOK_SECRET is required')` si falta el secreto.
  - `PrismaService extends PrismaClient`, que usa `@prisma/adapter-pg` con `databaseUrl`.
  - Cliente generado en `src/generated/prisma` (generator `prisma-client` con `moduleFormat = "cjs"`).
- Scripts: `dev` (`nest start --watch`), `build` (`prisma generate && nest build`), `typecheck` (`prisma generate && tsc --noEmit`), `lint`, `test` (`vitest run`), `db:pull`, `ingest:fixtures`, `ingest:reset`, `fixtures:generate`.

- [ ] **Step 1: Pedir al usuario la cadena de conexión de Supavisor** (modo transacción, puerto 6543) y guardarla en `apps/bff/.env` como `DATABASE_URL`, junto con un `WEBHOOK_SECRET` aleatorio.
- [ ] **Step 2: Tests**
  - `health.controller.test.ts`: `new HealthController().check()` devuelve `{ status: 'ok' }`.
  - `env.test.ts`:
    - `loadEnv({ WEBHOOK_SECRET: 's' }).port === 4000`;
    - `loadEnv({})` lanza `'WEBHOOK_SECRET is required'`;
    - `loadEnv({ WEBHOOK_SECRET: 's', PORT: '4100' }).port === 4100`.
- [ ] **Step 3:** ejecutar `pnpm --filter @platzifc/bff test` → FAIL (los módulos no existen).
- [ ] **Step 4: Implementar el esqueleto.**
  - `main.ts`: `NestFactory.create(AppModule, { rawBody: true })`, Swagger en `/docs` y el puerto de `loadEnv()`. Carga `.env` con `process.loadEnvFile` si existe.
  - `prisma.config.ts`: no falla si falta `DATABASE_URL`.
  - `schema.prisma`: `schemas = ["sports", "ops"]`.
  - Ejecutar `pnpm --filter @platzifc/bff db:pull`.
  - Recortar el schema a todo `sports` (sin la vista materializada) más `ops.webhook_inbox`, y subirlo al repo.
- [ ] **Step 5: Verificar**
  - Ejecutar `pnpm --filter @platzifc/bff test && pnpm --filter @platzifc/bff build && pnpm lint && pnpm typecheck`. Todo debe salir en verde.
  - `pnpm --filter @platzifc/bff dev` y `curl localhost:4000/health` → `{"status":"ok"}`.
- [ ] **Step 6: Commit** `feat(bff): esqueleto NestJS con Prisma vía Supavisor`

### Task 2: Función de clasificación y consultas de coherencia

**Files:**
- Create: `supabase/migrations/<version>_standings_recalc.sql`
- Create: `supabase/checks/sports_coherence.sql`

**Interfaces:**
- Produces:
  - `sports.recalculate_standings(p_season_id uuid) returns void`. Es `security definer` con `search_path = ''` y `execute` solo para `service_role` y `postgres`.
  - Borra las filas de `sports.standings` de esa temporada con `group_name = ''` y las reinserta: una por cada equipo que aparece en algún partido de la temporada, incluidos los que tienen 0 jugados.
  - Solo cuentan los partidos `finished`, con 3/1/0 puntos y la posición calculada con `row_number()` según el desempate global.
  - `form`: hasta 5 letras `W`/`D`/`L` de los últimos partidos terminados, de más antiguo a más reciente.
- `sports_coherence.sql` tiene 4 consultas. Cada una devuelve filas **solo si hay una violación**:
  1. **Marcador ≠ goles:** el marcador no coincide con los goles de `match_events`. Cuentan los tipos `goal`, `penalty_goal` y `own_goal`, sumados al `team_id` del evento, que es el equipo beneficiado.
  2. **Goleador fuera de la alineación:** el autor de un gol o tarjeta no está en `lineups` de ese partido.
  3. **Clasificación ≠ resultados:** `standings.points` no es igual a 3·won + drawn, o won+drawn+lost no es igual a played, o played no coincide con los partidos terminados del equipo.
  4. **Dorsal repetido:** dos jugadores con el mismo dorsal en `squad_memberships` activas de un mismo equipo y temporada.

- [ ] **Step 1: Escribir el test SQL**, que se ejecuta con `execute_sql`.
  - Un bloque `do $$ … $$` crea una competición, una temporada, 3 equipos y 2 partidos `finished`: A 2-0 B y B 1-1 C.
  - Llama a la función y comprueba con `raise exception` en cada caso:
    - A: 1.º, 3 puntos, forma `'W'`;
    - C: 2.º, 1 punto, diferencia de goles 0;
    - B: 3.º, 1 punto, diferencia de goles -2.
  - Termina con `raise exception 'standings-test-ok'` para deshacerlo todo.
- [ ] **Step 2:** ejecutarlo → error `function sports.recalculate_standings(uuid) does not exist`.
- [ ] **Step 3:** aplicar la migración con `apply_migration` (name `standings_recalc`) y copiar el fichero con la versión que devuelve `list_migrations`.
- [ ] **Step 4:** volver a ejecutar el test → el único error es `standings-test-ok`. Después, `get_advisors` (security) no debe mostrar avisos nuevos sobre la función.
- [ ] **Step 5: Commit** `feat(db): recálculo de la clasificación y consultas de coherencia`

### Task 3: Generador determinista de la temporada

**Files:**
- Create: `apps/bff/src/sports-provider/sportmonks.types.ts`. Tipos con la forma de Sportmonks: `SmLeague`, `SmSeason`, `SmTeam`, `SmVenue`, `SmPlayer`, `SmSquadEntry`, `SmCoach`, `SmInjury`, `SmFixture`, `SmEvent`, `SmLineup`, `SmStatistic`, y `SmSeasonDump`, que los agrupa todos.
- Create: `apps/bff/src/sports-provider/fixtures/generator/{prng.ts,names.ts,schedule.ts,squads.ts,simulate.ts,crest.ts,index.ts}`
- Create: `apps/bff/scripts/generate-fixtures.ts`
- Generated (se suben al repo): `apps/bff/fixtures/season-2026-27.json` y `apps/web/public/crests/{slug}.svg` (20 ficheros)
- Test: `apps/bff/src/sports-provider/fixtures/generator/generator.test.ts`

**Interfaces:**
- Produces:
  - `generateSeason(opts: { seed: number; cutoff: string }): SmSeasonDump`, donde `cutoff = '2026-12-05T00:00:00+01:00'` y el script usa `seed = 2026`.
  - `crestSvg(team: { shortName: string; colors: [string, string] }): string`.
- Reglas de datos:
  - **Equipos:** 20, uno de ellos Platzi FC.
  - **Plantillas:** 25 jugadores por equipo (3 porteros, 8 defensas, 8 centrocampistas y 6 delanteros), con dorsales únicos entre 1 y 35.
  - **Platzi FC:** además, 4 miembros del cuerpo técnico (`head_coach`, `assistant_coach`, `goalkeeper_coach`, `physio`) y 2 lesionados, uno de ellos ya recuperado.
  - **Calendario:** método del círculo y segunda vuelta espejo. Jornadas semanales en sábado y domingo, a las 16:00, 18:30 o 21:00 (Madrid), con parones para que la última jornada caiga entre el 2027-05-29 y el 2027-05-30.
  - **Alineaciones:** sistema 4-3-3 con 11 titulares (`grid_position` `"fila:columna"`) y 9 suplentes. Un capitán.
  - **Eventos de un partido terminado:**
    - 0–5 cambios por equipo, entre el minuto 46 y el 88;
    - goles con un generador de tipo Poisson ponderado por la fuerza de cada equipo, y la mitad con asistencia en `related_player_id`;
    - unas 3 amarillas por partido y una roja ocasional;
    - en `own_goal`, `team_id` es el equipo beneficiado.
  - **Estadísticas por equipo:** las posesiones suman 100 y se cumple `shots ≥ shots_on_target ≥ goles`.
  - **`provider_id`:** cadenas estables y únicas por tipo (`team-01`, `player-01-07`, `fixture-r05-03`…).
  - **Escudos:** `crest_url` = `/crests/{slug}.svg`. Los jugadores tienen `photo_url` a `null`.

- [ ] **Step 1: Escribir los tests de `generator.test.ts`**, todos sobre `const s = generateSeason({ seed: 2026, cutoff })`:
  - **Determinismo:** `generateSeason` con la misma semilla da un resultado `toEqual`.
  - **Volumen:** 20 equipos, 380 partidos, cada equipo juega 38 (19 en casa) y cada pareja se enfrenta dos veces con los papeles de local y visitante cambiados.
  - **Estado y fechas:** todo partido terminado tiene `kickoff < cutoff` y todo programado `kickoff ≥ cutoff`. Todos los `kickoff` caen entre el 2026-08-15 y el 2027-05-30.
  - **Marcador:** en cada partido terminado, el marcador de cada lado es igual al número de goles de su `team_id`.
  - **Jugador en el campo:** el autor de cada gol o tarjeta estaba en el campo en ese minuto. Es decir, era titular y no había salido, o había entrado antes.
  - **Cambios:** quien sale estaba en el campo y quien entra estaba en el banquillo.
  - **Plantilla:** no hay dorsales repetidos dentro de un equipo, y los slugs de los jugadores son únicos.
  - **Club propio:** existe exactamente un equipo con slug `platzi-fc`.
- [ ] **Step 2:** ejecutar `pnpm --filter @platzifc/bff exec vitest run src/sports-provider/fixtures` → FAIL.
- [ ] **Step 3: Implementar el generador.** PRNG mulberry32 en `prng.ts`. El resto de los módulos son funciones puras.
- [ ] **Step 4:** volver a ejecutar los tests → PASS. Después, `pnpm --filter @platzifc/bff fixtures:generate` escribe el JSON y los 20 SVG. Ejecutarlo dos veces seguidas no debe producir `git diff`.
- [ ] **Step 5: Commit** `feat(bff): generador determinista de la temporada 2026/27 ficticia`

### Task 4: Adaptador `FixtureSportsProvider` y mapeo de Sportmonks

**Files:**
- Create: `apps/bff/src/sports-provider/sports-provider.ts`, `fixture-sports-provider.ts` y `sportmonks.mapper.ts`
- Create: `apps/bff/src/ingestion/domain.ts`, con las entradas que recibe el writer
- Test: `apps/bff/src/sports-provider/fixture-sports-provider.test.ts` y `sportmonks.mapper.test.ts`

**Interfaces:**
- Produces, en `sports-provider.ts`:

```ts
export type ProviderEventType =
  | 'competition.upserted' | 'team.upserted' | 'player.upserted' | 'squad.upserted'
  | 'staff.upserted' | 'injury.upserted' | 'match.upserted' | 'match.finished';
export interface ProviderEvent { externalId: string; type: ProviderEventType; payload: unknown } // payload con forma Sm*
export interface SportsProvider { events(): AsyncIterable<ProviderEvent> }
```

- `FixtureSportsProvider(dumpPath)`:
  - Emite los eventos en el orden de las dependencias: competition → teams → players → squads → staff → injuries → `match.upserted` (los 380) → `match.finished` (los terminados, por orden de `kickoff`).
  - `externalId = \`${type}:${providerId}:v1\``.
- Produces, en `sportmonks.mapper.ts`: `toDomain(event: ProviderEvent): DomainCommand`.
  - `DomainCommand` es una unión discriminada por `kind`, con estas formas definidas en `domain.ts`:
    - `CompetitionSeasonInput`: competición y temporada `{ name: '2026/27', startsOn, endsOn, isCurrent }`.
    - `TeamInput`: equipo y estadio; `venue.location` como `{ lat, lng }`.
    - `PlayerInput`, `SquadInput` y `StaffInput`.
    - `InjuryInput`.
    - `MatchInput`.
    - `MatchResultInput`: `{ matchProviderId, homeScore, awayScore, attendance, referee, events[], lineups[], teamStats[] }`.
  - Todas las referencias entre entidades son `provider_id` del proveedor, nunca uuid.
  - Si el `type` es desconocido, lanza `Error('unsupported event type: <type>')`.

- [ ] **Step 1: Escribir los tests**
  - **Orden de emisión:** el primer evento es `competition.upserted` y no aparece ningún `player.upserted` antes del último `team.upserted`.
  - **Volumen:** el número de `match.upserted` es 380 y el de `match.finished` es igual al de partidos `finished` del dump.
  - **Identificadores:** todos los `externalId` son únicos.
  - **Mapeo de partido terminado:** `toDomain` de un `match.finished` da `kind: 'matchResult'`, con `homeScore` igual a los goles del local.
  - **Gol en propia puerta:** `own_goal` conserva el `team_id` del equipo beneficiado.
  - **Tipo desconocido:** `toDomain` lanza el error anterior.
- [ ] **Step 2:** ejecutar `vitest run src/sports-provider` → FAIL.
- [ ] **Step 3: Implementar** el adaptador y el mapper.
- [ ] **Step 4:** volver a ejecutarlo → PASS.
- [ ] **Step 5: Commit** `feat(bff): adaptador de proveedor simulado y mapeo de Sportmonks`

### Task 5: Núcleo de ingesta (firma, bandeja y writer en memoria)

**Files:**
- Create: `apps/bff/src/ingestion/signature.ts`, `sports-writer.ts` (interfaz), `inbox-repository.ts` (interfaz), `inbox.service.ts`, `revalidation.ts`, `in-memory/in-memory-sports-writer.ts` e `in-memory/in-memory-inbox-repository.ts`
- Test: `apps/bff/src/ingestion/signature.test.ts`, `inbox.service.test.ts` y `in-memory/in-memory-sports-writer.test.ts`

**Interfaces:**
- Produces:

```ts
// signature.ts — cabecera 'x-platzifc-signature' = hex(HMAC-SHA256(secret, rawBody))
export function sign(secret: string, rawBody: string | Buffer): string;
export function verify(secret: string, rawBody: string | Buffer, signature: string | undefined): boolean; // timingSafeEqual

// sports-writer.ts — cada método es atómico; lanza MissingDependencyError si falta un provider_id referenciado
export interface SportsWriter {
  upsertCompetitionSeason(i: CompetitionSeasonInput): Promise<void>; // is_current exclusivo por competición
  upsertTeam(i: TeamInput): Promise<void>;
  upsertPlayer(i: PlayerInput): Promise<void>;
  upsertSquad(i: SquadInput): Promise<void>;
  upsertStaff(i: StaffInput): Promise<void>;
  upsertInjury(i: InjuryInput): Promise<void>;
  upsertMatch(i: MatchInput): Promise<void>;
  replaceMatchResult(i: MatchResultInput): Promise<{ seasonProviderKey: string }>; // reemplaza eventos/alineaciones/stats + status finished + recalcula la clasificación
}
export class MissingDependencyError extends Error {}

// inbox-repository.ts
export type InboxStatus = 'pending' | 'processing' | 'processed' | 'failed';
export interface InboxRecord { id: string; status: InboxStatus; attempts: number }
export interface InboxRepository {
  findOrCreate(source: 'sports', externalId: string, eventType: string, payload: unknown): Promise<InboxRecord>;
  markProcessing(id: string): Promise<number>; // devuelve attempts ya incrementado
  markProcessed(id: string): Promise<void>;
  markFailed(id: string, error: string): Promise<void>;
}

// inbox.service.ts
export type IngestResult = 'processed' | 'skipped' | 'failed' | 'exhausted';
export class InboxService {
  constructor(inbox: InboxRepository, writer: SportsWriter, revalidator: Revalidator);
  ingest(event: ProviderEvent): Promise<IngestResult>;
}

// revalidation.ts — POST {WEB_URL}/api/revalidate {tags} con cabecera x-revalidate-secret; no-op sin WEB_URL; nunca lanza
export interface Revalidator { revalidate(tags: string[]): Promise<void> }
export function tagsFor(type: ProviderEventType): string[];
```

- `tagsFor`:
  - `match.*` → `['matches', 'home']`, y `match.finished` añade `'standings'`;
  - `player.*`, `squad.*`, `staff.*` e `injury.*` → `['squad', 'players']`;
  - `team.*` y `competition.*` → todas.
- Lógica de `ingest`:
  - Si el registro está `processed`, devuelve `skipped`.
  - Si `attempts ≥ 5`, devuelve `exhausted` sin llamar al writer.
  - Si no, `markProcessing` → `toDomain` → el writer correspondiente → `markProcessed` → `revalidate` → `processed`.
  - Si el writer lanza, `markFailed(mensaje)` y devuelve `failed`.

- [ ] **Step 1: Escribir los tests**
  - **`signature.test.ts`:**
    - `verify(s, body, sign(s, body))` es `true`;
    - con otro body da `false`;
    - con `undefined` da `false`;
    - con una firma de otra longitud da `false` sin lanzar.
  - **`inbox.service.test.ts`**, con los repositorios en memoria y un `Revalidator` espía:
    - **Primer envío:** el primer `ingest` de un evento de equipo da `'processed'`, y `revalidate` recibe `tagsFor('team.upserted')`.
    - **Reenvío de un evento procesado:** devuelve `'skipped'` y el writer no se vuelve a llamar.
    - **Dependencia que falta:** un `player.upserted` antes de su equipo da `'failed'`, con `attempts === 1` y el error guardado. Se ingiere el equipo, se reenvía el jugador → `'processed'`, con `attempts === 2`. *(Review Focus 5.)*
    - **Tope de intentos:** un evento que siempre falla, enviado 6 veces, da `'failed'` 5 veces y luego `'exhausted'`, y el writer recibe 5 llamadas.
    - **Idempotencia:** recorrer dos veces todos los eventos de `FixtureSportsProvider` sobre el dump real deja contadores idénticos: `writer.counts()` (equipos, jugadores, partidos, eventos, alineaciones) no cambia en la segunda pasada, y la segunda pasada devuelve solo `'skipped'`.
  - **`in-memory-sports-writer.test.ts`:** `replaceMatchResult` dos veces para el mismo partido, la segunda con un gol menos, deja solo los eventos de la segunda, y el marcador coincide.
- [ ] **Step 2:** ejecutar `vitest run src/ingestion` → FAIL.
- [ ] **Step 3: Implementar.** El writer en memoria guarda mapas por `provider_id`, lanza `MissingDependencyError` igual que lo haría la FK, y expone `counts()` solo para los tests.
- [ ] **Step 4:** volver a ejecutarlo → PASS.
- [ ] **Step 5: Commit** `feat(bff): bandeja de webhooks idempotente con reintentos`

### Task 6: Persistencia con Prisma, webhook y comandos de ingesta

**Files:**
- Create: `apps/bff/src/ingestion/prisma/prisma-sports-writer.ts`, `prisma/prisma-inbox-repository.ts`, `webhook.controller.ts` e `ingestion.module.ts`
- Create: `apps/bff/scripts/ingest-fixtures.ts` y `scripts/reset-sports.ts`
- Test: `apps/bff/src/ingestion/webhook.controller.test.ts` y `prisma/prisma-sports-writer.int.test.ts` (`describe.skipIf(!process.env.DATABASE_URL)`)
- Modify: `apps/bff/vitest.config.ts`. La cobertura excluye `src/main.ts`, `src/generated/**`, `**/prisma-*.ts` y `scripts/**`, con un umbral de líneas de 70.

**Interfaces:**
- Consumes: `SportsWriter`, `InboxRepository`, `InboxService`, `verify` (Task 5) y `FixtureSportsProvider` (Task 4).
- Produces:
  - **`POST /webhooks/sports`** con el body `{ externalId, type, payload }`.
    - Firma inválida → 401.
    - Body inválido → 400.
    - Si no, 202 con `{ result: IngestResult }`.
  - **`PrismaSportsWriter`:**
    - Hace upsert por `provider_id`. Para `seasons`, por `(competition_id, name)`.
    - `replaceMatchResult` trabaja en una transacción interactiva:
      1. actualiza el partido;
      2. borra y vuelve a insertar con `createMany` eventos, alineaciones y `match_team_stats`;
      3. ejecuta `select sports.recalculate_standings($1)`.
    - `venue.location` se escribe con `$executeRaw` y `ST_SetSRID(ST_MakePoint(lng, lat), 4326)`.
  - **`ingest:fixtures`** (tsx):
    - Lee los eventos del adaptador, firma cada uno y lo envía en secuencia a `${BFF_URL:-http://localhost:4000}/webhooks/sports`.
    - Al terminar, imprime un recuento por resultado.
    - Termina con código ≠ 0 si queda algún `failed` o `exhausted`.
  - **`ingest:reset`** (tsx + pg): pide confirmación por argumento (`--yes`) y hace `truncate` de las tablas de `sports.*` y `delete from ops.webhook_inbox where source = 'sports'`.

- [ ] **Step 1: Escribir los tests**
  - **`webhook.controller.test.ts`**, instanciando el controller con un `InboxService` falso:
    - sin firma lanza `UnauthorizedException`;
    - con una firma válida devuelve `{ result: 'processed' }`;
    - con un body sin `externalId` lanza `BadRequestException`.
  - **Integración:** ingerir todo el dump con `InboxService` y `PrismaSportsWriter` dos veces. Comprobar que `count(*)` de `sports.players`, `matches`, `match_events`, `lineups` y `standings` no cambia, y que `standings` tiene 20 filas.
- [ ] **Step 2:** `vitest run src/ingestion/webhook.controller.test.ts` → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** volver a ejecutarlo → PASS. `pnpm --filter @platzifc/bff test -- --coverage` → líneas ≥ 70 %.
- [ ] **Step 5: Ingesta real.**
  - Con `pnpm --filter @platzifc/bff dev` en marcha, ejecutar `pnpm --filter @platzifc/bff ingest:fixtures`. Debe terminar con 0 `failed` y 0 `exhausted`.
  - Volver a ejecutarlo: todo debe salir `skipped`.
  - Lanzar el test de integración con `DATABASE_URL` → PASS.
- [ ] **Step 6: Coherencia.** Ejecutar cada consulta de `supabase/checks/sports_coherence.sql` con MCP `execute_sql` → 0 filas en todas.
- [ ] **Step 7: Commit** `feat(bff): persistencia con Prisma, webhook firmado y comandos de ingesta`

### Task 7: Contratos y API de lectura `/v1`

**Files:**
- Create: `packages/types/src/sports.ts` (y re-exportarlo desde `src/index.ts`)
- Create: `apps/bff/src/read/sports-reader.ts` (interfaz), `prisma-sports-reader.ts`, `mappers.ts`, `slugs.ts`, `read.controller.ts` y `read.module.ts`
- Test: `apps/bff/src/read/slugs.test.ts`, `mappers.test.ts` y `read.controller.test.ts`

**Interfaces:**
- Produces, en `packages/types/src/sports.ts`:

```ts
export type MatchStatus = 'scheduled' | 'live' | 'half_time' | 'finished' | 'postponed' | 'cancelled';
export type PlayerPosition = 'goalkeeper' | 'defender' | 'midfielder' | 'forward';
export type MatchEventType = 'goal' | 'own_goal' | 'penalty_goal' | 'penalty_missed' | 'yellow_card' | 'red_card' | 'substitution' | 'var';
export interface TeamRef { slug: string; name: string; shortName: string; crestUrl: string | null; isOwnClub: boolean }
export interface CompetitionRef { slug: string; name: string }
export interface MatchSummary { seasonSlug: string; slug: string; competition: CompetitionRef; round: string | null; kickoffAt: string; status: MatchStatus; home: TeamRef; away: TeamRef; homeScore: number | null; awayScore: number | null; venueName: string | null }
export interface PersonRef { slug: string; name: string }
export interface MatchEventDto { minute: number; extraMinute: number | null; type: MatchEventType; side: 'home' | 'away'; player: PersonRef | null; relatedPlayer: PersonRef | null }
export interface LineupPlayer { player: PersonRef; shirtNumber: number | null; positionLabel: string | null; isStarter: boolean; isCaptain: boolean }
export interface TeamMatchStats { formation: string | null; possessionPct: number | null; shots: number | null; shotsOnTarget: number | null; corners: number | null; fouls: number | null; offsides: number | null }
export interface MatchDetail extends MatchSummary { referee: string | null; attendance: number | null; events: MatchEventDto[]; lineups: { home: LineupPlayer[]; away: LineupPlayer[] }; stats: { home: TeamMatchStats | null; away: TeamMatchStats | null } }
export interface SquadPlayer { slug: string; name: string; shirtNumber: number | null; position: PlayerPosition | null; nationalityCode: string | null; photoUrl: string | null }
export interface SquadResponse { team: TeamRef; seasonSlug: string; players: SquadPlayer[]; staff: { fullName: string; role: string }[]; injured: { player: PersonRef; description: string; expectedReturnOn: string | null }[] }
export interface PlayerSeasonNumbers { appearances: number; starts: number; goals: number; yellowCards: number; redCards: number }
export interface PlayerDetail extends SquadPlayer { firstName: string; lastName: string; birthDate: string | null; heightCm: number | null; weightKg: number | null; preferredFoot: 'left' | 'right' | 'both' | null; season: PlayerSeasonNumbers }
export interface StandingRow { position: number; team: TeamRef; played: number; won: number; drawn: number; lost: number; goalsFor: number; goalsAgainst: number; goalDiff: number; points: number; form: string | null }
export interface StandingsResponse { competition: CompetitionRef; seasonSlug: string; rows: StandingRow[] }
export interface HomeSummary { nextMatch: MatchSummary | null; lastMatch: MatchSummary | null; standings: StandingsResponse | null } // rows: 5 alrededor del club
```

- `slugs.ts`:
  - `seasonSlug('2026/27') === '2026-27'`;
  - `matchSlug(homeSlug, awaySlug, kickoffAt: Date)` usa la fecha de `Europe/Madrid`;
  - `parseMatchSlug(s)` devuelve `{ homeSlug, awaySlug, date } | null`, con la expresión `^(.+)-vs-(.+)-(\d{4}-\d{2}-\d{2})$`.
- `mappers.ts`:
  - `aroundOwnClub(rows: StandingRow[], size = 5): StandingRow[]` toma una ventana centrada en el club, ajustada a los extremos de la tabla.
  - `playerName(p)` devuelve `known_as ?? \`${first_name} ${last_name}\``.
- **`SportsReader`:** `getSquad()`, `getPlayer(slug)`, `listOwnMatches(status: 'scheduled' | 'finished')`, `getMatch(seasonSlug, matchSlug)`, `getStandings(competitionSlug)` y `getHomeSummary()`.
  - Los que buscan un recurso concreto devuelven `null` si no existe.
  - La temporada es siempre la `is_current` de `liga`.
  - `listOwnMatches('scheduled')` ordena por `kickoff` ascendente y `'finished'`, descendente.
  - `nextMatch` es el primer partido `scheduled`; `lastMatch`, el último `finished`.
  - `PlayerSeasonNumbers` se calcula con `lineups` (`appearances`, `starts`) y con `match_events` (`goals`: `goal` y `penalty_goal`; tarjetas).
- **Rutas:**
  - `GET /v1/teams/own/squad`, `GET /v1/players/:slug`, `GET /v1/matches?status=scheduled|finished`, `GET /v1/matches/:season/:slug`, `GET /v1/competitions/:slug/standings` y `GET /v1/home/summary`.
  - Si el reader devuelve `null` → 404. Un `status` inválido → 400.

- [ ] **Step 1: Escribir los tests**
  - **Temporada:** `seasonSlug`.
  - **Slug de partido:**
    - `matchSlug('platzi-fc', 'union-ribera', new Date('2026-10-03T22:30:00Z'))` da `'platzi-fc-vs-union-ribera-2026-10-04'`, porque en Madrid ya es día 4;
    - `parseMatchSlug` recupera las partes;
    - `parseMatchSlug('foo')` da `null`.
  - **Ventana de la clasificación:** `aroundOwnClub` con el club 1.º devuelve las posiciones 1–5; con el club 20.º, 16–20; con el club 10.º, 8–12.
  - **Controller con un reader falso:**
    - `getPlayer` → `null` hace que el controller lance `NotFoundException`;
    - `status=foo` lanza `BadRequestException`.
- [ ] **Step 2:** ejecutar `vitest run src/read` → FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** volver a ejecutarlo → PASS. Con el BFF en marcha:
  - `curl localhost:4000/v1/home/summary` → `standings.rows` tiene 5 filas y una con `team.isOwnClub` a `true`;
  - `curl localhost:4000/v1/players/no-existe` da 404;
  - `/docs` carga.
- [ ] **Step 5: Commit** `feat(bff): API de lectura /v1 con contratos compartidos`

### Task 8: Componentes de datos en `packages/ui`

**Files:**
- Create: los directorios en `packages/ui/src/components/` `TeamCrest`, `MatchCard`, `MatchStrip`, `StandingsTable`, `PlayerCard`, `EventTimeline`, `Lineup` y `DataUnavailable`. Cada uno con `X.tsx`, `X.test.tsx`, `X.stories.tsx` e `index.ts`, siguiendo el patrón de `PagePlaceholder`.

**Interfaces:**
- Consumes: tipos de `@platzifc/types` (Task 7).
- Produces. Todos reciben los textos ya traducidos y formateados, y `linkComponent?`:
  - `TeamCrest({ team: TeamRef, size?: 24 | 40 | 64 })`: `<img alt="">` si hay `crestUrl`, o las iniciales si no. Es decorativo: el nombre siempre aparece al lado.
  - `MatchCard({ match: MatchSummary, href, dateLabel, statusLabel, linkComponent? })`: un `<article>` con los equipos, el marcador o la hora, y un enlace al Match Center.
  - `MatchStrip({ next?: MatchCardProps, last?: MatchCardProps, labels: { next: string; last: string }, linkComponent? })`.
  - `StandingsTable({ rows: StandingRow[], caption, headers: { position; team; played; won; drawn; lost; goalsFor; goalsAgainst; goalDiff; points; form }, compact?: boolean })`:
    - `<table>` con un `<caption>` visible, `<th scope="col">` en las columnas y el nombre de cada equipo como `<th scope="row">`;
    - la fila del club propio lleva `aria-current="true"` y un estilo resaltado;
    - el envoltorio tiene `overflow-x-auto`, `tabIndex={0}` y `role="region"` con `aria-label={caption}`;
    - con `compact`, solo muestra posición, equipo, jugados y puntos.
  - `PlayerCard({ player: SquadPlayer, href, positionLabel, linkComponent? })`: muestra las iniciales si no hay foto.
  - `EventTimeline({ events: MatchEventDto[], typeLabels: Record<MatchEventType, string>, homeName, awayName })`: una `<ol>` en orden de minuto, con el texto del minuto como `45+2'`.
  - `Lineup({ title, starters: LineupPlayer[], bench: LineupPlayer[], labels: { starters; bench; captain } })`.
  - `DataUnavailable({ title, description })`: `role="status"`.

- [ ] **Step 1: Escribir los tests** con Testing Library, uno o dos por componente:
  - **`StandingsTable`:** la fila del club tiene `aria-current="true"`, `getByRole('table', { name: caption })` existe y, con `compact`, no hay columna `won`.
  - **`MatchCard`:**
    - un partido terminado muestra `2 – 1`;
    - uno programado muestra `dateLabel`;
    - el enlace apunta a `href`.
  - **`EventTimeline`:** muestra `45+2'` y respeta el orden.
  - **`DataUnavailable`:** `getByRole('status')` contiene el título.
  - **`TeamCrest`:** sin `crestUrl`, muestra las iniciales.
- [ ] **Step 2:** ejecutar `pnpm --filter @platzifc/ui exec vitest run` → FAIL.
- [ ] **Step 3: Implementar** con los tokens existentes, el verde solo como fondo y sin next-intl.
- [ ] **Step 4:** volver a ejecutarlo → PASS. `pnpm --filter @platzifc/ui build-storybook` compila.
- [ ] **Step 5: Commit** `feat(ui): componentes de partido, clasificación, plantilla y estado sin datos`

### Task 9: Capa de datos del front, revalidación y BFF mock para e2e

**Files:**
- Create: `apps/web/src/lib/bff.ts`, `src/lib/bff.test.ts`, `src/lib/crumbs.ts`, `src/lib/format.ts`, `src/lib/format.test.ts` y `src/app/api/revalidate/route.ts`
- Create: `apps/web/e2e/mock-bff/server.mjs` y `e2e/mock-bff/data/*.json` (home, squad, `player-<slug>`, matches-scheduled, matches-finished, `match-<slug>`, standings-liga)
- Create: `apps/web/.env.example` (`BFF_URL=http://localhost:4000` y `REVALIDATE_SECRET=`)
- Modify:
  - `apps/web/playwright.config.ts`: el `webServer.command` arranca el mock y la web en el mismo comando, para que el mock ya responda durante el build: `node e2e/mock-bff/server.mjs & BFF_URL=http://localhost:3200 pnpm build && BFF_URL=http://localhost:3200 pnpm start -p 3100`.
  - `src/app/[locale]/[...path]/page.tsx`: usar `crumbs.ts`.
  - `messages/{es,en}.json`: namespace `data`.

**Interfaces:**
- Produces:

```ts
// bff.ts
export type BffResult<T> = { ok: true; data: T } | { ok: false; reason: 'not_found' | 'unavailable' };
export async function bffGet<T>(path: string, opts: { tags: string[]; revalidate: number }): Promise<BffResult<T>>;
// 404 → not_found; error de red, timeout de 5 s o 5xx → unavailable (y console.error); BFF_URL por defecto http://localhost:4000

// crumbs.ts
export async function getCrumbs(locale: string, segments: string[], lastLabel?: string): Promise<NavLink[]>;

// format.ts — siempre en timeZone 'Europe/Madrid'
export function formatKickoff(iso: string, locale: Locale): string; // p. ej. 'sáb 12 dic · 18:30'
export function formatMinute(minute: number, extra: number | null): string; // "45+2'"
```

- `POST /api/revalidate`:
  - si la cabecera `x-revalidate-secret` no coincide con `REVALIDATE_SECRET`, o esta variable no existe → 401;
  - si coincide, ejecuta `revalidateTag(tag)` para cada tag del body `{ tags: string[] }` y devuelve 200.
- **Mock:** `server.mjs` sirve los JSON por ruta en el puerto 3200 y devuelve 404 en lo demás. Sus datos son pequeños pero coherentes: 3 jugadores, 2 partidos terminados, 2 programados y la tabla de 20 equipos, todos con nombres ficticios.
  - Debe existir el jugador con slug `peña-andú`. Su nombre debe decodificarse bien para que se cumpla el caso de las tildes que ya existe.
- **Namespace `data` en los mensajes:**
  - `unavailableTitle` y `unavailableDescription`;
  - `positions.{goalkeeper,defender,midfielder,forward}`;
  - `status.{scheduled,finished,live,…}` y `events.{goal,…}`;
  - `table.{caption,position,team,played,won,drawn,lost,goalsFor,goalsAgainst,goalDiff,points,form}`;
  - `match.{next,last,starters,bench,captain,referee,attendance,stats,…}`.

- [ ] **Step 1: Escribir los tests**
  - **`bff.test.ts`**, con `vi.stubGlobal('fetch', …)`:
    - un 200 da `{ ok: true }` con los datos;
    - un 404 da `not_found`;
    - un 503 da `unavailable`;
    - si `fetch` lanza, también `unavailable`;
    - `fetch` se llama con `next: { tags, revalidate }`.
  - **`format.test.ts`:**
    - `formatMinute(45, 2) === "45+2'"`;
    - `formatKickoff('2026-10-03T22:30:00Z', 'es')` contiene `4` y `00:30`.
- [ ] **Step 2:** ejecutar `pnpm --filter @platzifc/web exec vitest run src/lib` → FAIL.
- [ ] **Step 3: Implementar.** El test de paridad de mensajes debe seguir en verde.
- [ ] **Step 4:** volver a ejecutarlo → PASS. Comprobar la revalidación: `curl -X POST localhost:3000/api/revalidate` sin secreto da 401.
- [ ] **Step 5: Commit** `feat(web): cliente del BFF, revalidación por tags y BFF mock para e2e`

### Task 10: Home, plantilla y ficha de jugador

**Files:**
- Modify: `apps/web/src/app/[locale]/page.tsx`. El h1 `Platzi FC` se queda, y se añaden `MatchStrip` (bloque 4) y `StandingsTable compact` (bloque 6) con un enlace a la tabla completa.
- Create: `apps/web/src/app/[locale]/equipos/primer-equipo/plantilla/page.tsx` y `plantilla/[slug]/page.tsx`
- Create: `apps/web/e2e/data-pages.spec.ts`
- Modify: `apps/web/e2e/smoke.spec.ts`. Los casos de "ruta dinámica con página vacía" pasan a una ruta que sigue siendo placeholder: `/es/equipos/primer-equipo/cuerpo-tecnico/luka-perez`. El caso de las tildes usa el jugador `peña-andú` del mock.

**Interfaces:**
- Consumes: `bffGet`, `getCrumbs` y `formatKickoff` (Task 9), y los componentes de la Task 8.
- Llamadas al BFF:
  - **Home:** `/v1/home/summary`, tags `['home']`, revalidate 60.
  - **Plantilla:** `/v1/teams/own/squad`, tags `['squad']`, 3600. Se agrupa por posición en el orden GK → DEF → MID → FWD, con `<h2>` por grupo.
  - **Jugador:** `/v1/players/:slug`, tags `['players']`, 3600. Su `generateMetadata` usa el nombre del jugador.
- Comportamiento de cada página:
  - `not_found` → `notFound()`;
  - `unavailable` → `DataUnavailable` con los textos de `data`;
  - siempre con migas de pan; en la ficha, la última miga es el nombre del jugador.

- [ ] **Step 1: Escribir los e2e de `data-pages.spec.ts`**, contra el mock:
  - **Home:** `/es` tiene la región del match strip con el próximo partido y una tabla con la fila del club `aria-current`.
  - **Plantilla:** `/es/equipos/primer-equipo/plantilla` muestra un h2 "Porteros" y un enlace a la ficha de cada jugador del mock.
  - **Ficha:** la ficha `/es/equipos/primer-equipo/plantilla/<slug del mock>` muestra un h1 con el nombre del jugador y sus goles de la temporada.
  - **Jugador inexistente:** `/es/equipos/primer-equipo/plantilla/no-existe` da 404. *(Review Focus 3.)*
  - **Accesibilidad:** axe sin violaciones y reflow a 320 px en las tres páginas, en `es` y en `en`.
- [ ] **Step 2:** ejecutar `pkill -f next-server; pnpm --filter @platzifc/web test:e2e` → FAIL en los casos nuevos.
- [ ] **Step 3: Implementar** las páginas.
- [ ] **Step 4:** volver a ejecutarlo → PASS en los dos proyectos (desktop y mobile).
- [ ] **Step 5: Commit** `feat(web): home con match strip y clasificación, plantilla y ficha de jugador`

### Task 11: Calendario, resultados, clasificación y Match Center

**Files:**
- Create: `apps/web/src/app/[locale]/partidos/calendario/page.tsx`, `partidos/resultados/page.tsx`, `partidos/clasificacion/[competicion]/page.tsx` y `partidos/[temporada]/[partido]/page.tsx`
- Modify: `apps/web/e2e/data-pages.spec.ts`

**Interfaces:**
- Consumes: Tasks 8 y 9. `SEASON_SLUG` de `config/sitemap.ts`, que se exporta si aún no lo está.
- Llamadas al BFF:
  - **Calendario y resultados:** `/v1/matches?status=scheduled|finished`, tags `['matches']`, revalidate 60. Una lista de `MatchCard` con enlace a `/partidos/{seasonSlug}/{slug}`.
  - **Clasificación:** `/v1/competitions/:competicion/standings`, tags `['standings']`, 60. `StandingsTable` completa.
  - **Match Center:**
    - si `temporada` no cumple `SEASON_SLUG` → `notFound()` **antes** de llamar al BFF;
    - si no, `/v1/matches/:temporada/:partido`, tags `['matches']`, 60;
    - contenido: cabecera con escudos, marcador, estado, fecha, estadio y árbitro; después `EventTimeline`, los dos `Lineup` y una tabla con las estadísticas por equipo;
    - `generateMetadata` con `"{local} – {visitante}"`.

- [ ] **Step 1: Añadir los e2e**
  - **Calendario:** `/es/partidos/calendario` lista los 2 partidos programados del mock, y el primero enlaza al Match Center.
  - **Resultados:** `/es/partidos/resultados` muestra los marcadores.
  - **Clasificación:** `/es/partidos/clasificacion/liga` muestra una tabla de 20 filas.
  - **Match Center:** `/es/partidos/2026-27/<slug terminado del mock>` muestra un h1 con los dos equipos, la lista de eventos y los titulares.
  - **Segmentos que no son temporada:** `/es/partidos/calendario/x` y `/es/partidos/abc/def` dan 404. *(Review Focus 1.)*
  - **Partido inexistente:** `/es/partidos/2026-27/no-existe` da 404.
  - **Subpestañas:** `/es/partidos/2026-27/<slug>/previa` da 200 con la página vacía. *(Review Focus 2.)*
  - **Accesibilidad:** axe y reflow a 320 px en las cuatro páginas.
- [ ] **Step 2:** ejecutar `pkill -f next-server; pnpm --filter @platzifc/web test:e2e` → FAIL en los casos nuevos.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4:** volver a ejecutarlo → PASS. Después, `pnpm lint && pnpm typecheck && pnpm test --force && pnpm build` → todo en verde.
- [ ] **Step 5: Commit** `feat(web): calendario, resultados, clasificación y Match Center`

### Task 12: Verificación de punta a punta, documentación y PR

**Files:**
- Modify:
  - `CLAUDE.md`: añadir `apps/bff`, los comandos `dev`/`ingest:fixtures`/`ingest:reset`/`fixtures:generate`, las variables de entorno, el BFF mock de los e2e y la ubicación de `supabase/checks`. Se sube al repo junto con el resto.
  - `README.md`: añadir un apartado "Arrancar con datos".
  - La memoria del proyecto.

- [ ] **Step 1: Arranque de punta a punta**
  - Configurar `apps/web/.env.local` con `BFF_URL=http://localhost:4000` y un `REVALIDATE_SECRET` igual al del BFF, y `WEB_URL=http://localhost:3000` en el BFF.
  - Arrancar `pnpm dev`, que levanta la web y el BFF.
  - Recorrer en el navegador (Playwright MCP) `/es`, la plantilla, una ficha, el calendario, los resultados, `/es/partidos/clasificacion/liga` y un Match Center, y hacer capturas.
- [ ] **Step 2: Revalidación en vivo**
  - Reenviar con el script un `match.finished` con `externalId` `…:v2` y un gol menos, usando una utilidad `ingest:fixtures -- --only <providerId> --version 2`. Esa opción se añade aquí si no existía.
  - El Match Center y la clasificación deben mostrar el cambio en menos de 60 s.
  - Las consultas de coherencia deben seguir dando 0 filas.
- [ ] **Step 3: Revisión final** con un subagente revisor sobre toda la rama, aplicando lo que encuentre.
- [ ] **Step 4: Commit y PR**
  - Commit `docs: BFF e ingesta en CLAUDE.md y README`.
  - `git push -u origin feat/bff-ingesta-deportiva`.
  - `gh pr create` contra `main` con un resumen, el plan de pruebas y las capturas, terminando con `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
