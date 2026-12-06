# Diseño: BFF, ingesta deportiva y primeras páginas con datos

**Intención:** arrancar el **Sprint 2** de `plan-cc.md` y, a la vez, **validar el modelo de datos** del Anexo A viéndolo en el front.

El Sprint 2 pide tres cosas:
- un BFF con un adaptador deportivo;
- la ingesta `webhook → ops.webhook_inbox → upsert en sports.*`;
- el esquema `sports` con lectura pública.

Todavía no hay contrato con Sportmonks, así que un **proveedor simulado**, hecho con fixtures, hace de fuente de datos. Esos datos de prueba entran por el mismo camino que usará el proveedor real. Para comprobar que el modelo aguanta, se adelantan en versión mínima algunas páginas de los sprints 3 y 4.

**Rama:** `feat/bff-ingesta-deportiva`, creada desde `main` después de fusionar el PR #1.

## Objetivos

1. **`apps/bff` (`@platzifc/bff`):**
   - NestJS + TypeScript, REST con OpenAPI (`@nestjs/swagger`) y Prisma como cliente vía Supavisor (decisión 3 y A.1 del plan).
2. **Capa de adaptadores deportivos:**
   - Una interfaz `SportsProvider` y una implementación `FixtureSportsProvider` que entrega una temporada completa con la forma de los payloads de Sportmonks.
   - Cambiar de proveedor solo debe exigir un adaptador nuevo.
3. **Ingesta idempotente:**
   - Firma: `POST /webhooks/sports` valida una firma HMAC.
   - Bandeja: inserta en `ops.webhook_inbox`; si `(source, external_id)` ya existe, no lo vuelve a procesar.
   - Upsert: escribe en `sports.*` por `provider_id`, o por la PK compuesta en las tablas que no tienen `provider_id`.
   - Revalidación: avisa a Next.js con `revalidateTag`.
   - Carga inicial: `pnpm --filter @platzifc/bff ingest:fixtures` envía todos los eventos del proveedor simulado por ese mismo camino. Lanzarlo dos veces deja la base igual.
4. **Clasificación coherente:** la función SQL `sports.recalculate_standings(season_id)`, en una migración nueva, se ejecuta al ingerir un partido `finished` (A.5.2). La clasificación sale de los resultados y no del fixture, así que no puede contradecirlos.
5. **API de lectura del BFF:** contratos en `packages/types`, que comparten el front y el BFF.
6. **Páginas reales en `apps/web`,** en Server Components, `es`/`en`, que leen del BFF:

| Ruta | Contenido mínimo |
|---|---|
| `/` (home) | Bloque 4: el match strip con el próximo partido y el último resultado. Bloque 6: la clasificación resumida, con las 5 posiciones alrededor del club |
| `/equipos/primer-equipo/plantilla` | Plantilla agrupada por posición: dorsal, foto o iniciales, nombre |
| `/equipos/primer-equipo/plantilla/[slug-jugador]` | Datos del jugador y su temporada: partidos, titularidades, goles y tarjetas, sacados de `lineups` y `match_events` |
| `/partidos/calendario` | Próximos partidos de la temporada actual |
| `/partidos/resultados` | Partidos terminados con su marcador |
| `/partidos/clasificacion/[competicion]` | Tabla completa. `/partidos/clasificacion` sigue en el placeholder y enlaza a la liga |
| `/partidos/[temporada]/[slug-partido]` | Match Center básico: cabecera con el marcador, eventos, alineaciones y estadísticas por equipo. Las subpestañas siguen en el placeholder |

## No objetivos

Cada uno llega más adelante en el plan:
- SQS, Redis, workers y el servicio `live` con SSE (Sprint 5).
- Filtros, exportación a iCal y vista lista/grid (sprints 3 y 4).
- Femenino, filial y academia: solo hay datos y páginas del primer equipo.
- Las tablas de la R3 (`player_match_stats`, `shots`, `player_season_stats`), según A.7.
- Sanity: no hay crónicas, previas ni biografías.
- Auth, `fans` y `commerce`.
- Desplegar el BFF en ECS, Terraform y Datadog.
- Supabase Branching.
- Partidos en estado `live` con datos que cambian.

## Anti-objetivos

- **Que el front lea Supabase directamente o se expongan esquemas en la Data API.** Rompe la decisión 3 del plan.
- **Insertar datos con SQL a mano en lugar de pasar por la ingesta.** Deja la mitad del Sprint 2 sin validar.
- **Datos incoherentes.** Cualquiera de estos casos invalida la prueba del modelo:
  - un goleador que no estaba en la alineación;
  - un marcador que no cuadra con los goles de `match_events`;
  - una clasificación que no cuadra con los resultados;
  - dorsales repetidos en la plantilla activa.
- **Equipos o jugadores reales.** Todo es ficticio.
- **Que la CI necesite credenciales de la base de datos para pasar.**

## Restricciones

- **Convenciones del repo:** monorepo Turborepo + pnpm 12 con versiones fijadas exactas y `allowBuilds` explícito. Prisma y su motor necesitarán `pnpm approve-builds`.
- **Versiones:** TypeScript 6 y ESLint 9 (ver `CLAUDE.md`).
- **Conexión a la base de datos:**
  - El BFF conecta por Supavisor en modo transacción, puerto 6543, con `DATABASE_URL` en `apps/bff/.env`, que no se sube al repo.
  - El usuario aporta la cadena de conexión: el MCP no da la contraseña.
  - El usuario de conexión es el `postgres` del pooler, que salta RLS. Es aceptable porque solo el BFF tiene acceso (A.4, `service_role`).
- **Esquema y migraciones:**
  - Prisma se usa solo como cliente: `prisma db pull` con `multiSchema` y únicamente el esquema `sports` y la tabla `ops.webhook_inbox` (A.1).
  - Las migraciones siguen siendo SQL en `supabase/migrations/`, aplicadas por MCP con el nombre igual a la versión registrada en remoto.
  - `geography` queda como `Unsupported`.
- **Front:**
  - Las páginas nuevas son rutas específicas que ganan al catch-all.
  - Los textos de UI van a `messages/{es,en}.json`.
  - Los componentes de presentación van a `packages/ui` y no importan next-intl.
  - Deben pasar axe (WCAG 2.2 AA) y el reflow a 320 px.
- **Caché de la tabla 1.3 del plan:** clasificación y calendario a 60 s, plantilla a 1 h. Las etiquetas por recurso se invalidan desde la ingesta.
- **Modo degradado (sección 6 del plan):** si el BFF no responde, la página muestra un estado "datos no disponibles" accesible y no un error 500.

## Enfoques considerados

1. **BFF con proveedor simulado y la ingesta real.** *Elegido por el usuario.* Es el Sprint 2 tal cual y valida restricciones, upserts e idempotencia. Para el proveedor real solo hay que cambiar el adaptador. Su coste: es lo más trabajoso y necesita la cadena de conexión.
2. **BFF con una semilla en `seed.sql`.** Es más rápido, pero no prueba la ingesta.
3. **Next.js leyendo Supabase directamente.** Rompe la decisión 3 del plan y obliga a exponer esquemas en la Data API. Descartado.

## Cómo (decidido)

### Datos del proveedor simulado

- **Competición:** una liga ficticia, "Liga Nacional", de 20 equipos ficticios con escudos SVG generados. Temporada `2026/27` (`is_current`), del 2026-08-15 al 2027-05-30, con 38 jornadas a doble vuelta.
- **Estado según la fecha:**
  - los partidos con `kickoff_at` anterior al **2026-12-05** están `finished`, con marcador, eventos, alineaciones y estadísticas;
  - el resto están `scheduled`;
  - esa fecha de corte es fija en el fixture y no depende de `now()`, para que los datos sean deterministas.
- **Equipos, estadios y plantillas:**
  - Platzi FC (`is_own_club = true`, `squad = first_team`) y su estadio con `location`.
  - Cada equipo tiene su estadio y una plantilla de unos 25 jugadores con dorsales únicos y posiciones realistas (2–3 porteros…). Platzi FC tiene además cuerpo técnico y 1–2 lesionados.
- **Generación:**
  - Un generador determinista con PRNG con semilla fija, en `apps/bff/fixtures/`, produce el JSON.
  - El JSON generado se sube al repo, para que se pueda revisar y reproducir.
  - Los `provider_id` son estables.
- **Coherencia por construcción:**
  - los goles y las tarjetas solo son de jugadores que estaban en el campo según la alineación y los cambios;
  - el marcador es igual a los eventos de gol;
  - los cambios tienen sentido: el que sale era titular o había entrado antes.

### Ingesta

- **Interfaces:**
  - El adaptador expone eventos tipados (`competition.upserted`, `team.upserted`, `player.upserted`, `squad.upserted`, `match.upserted`, `match.finished` con eventos, alineaciones y estadísticas…).
  - Cada evento lleva un `external_id` único.
- **Procesamiento:**
  - Lo hace un `InboxProcessor` síncrono detrás de una interfaz de cola, para enchufar SQS sin tocar los handlers.
  - Cada evento se procesa en una transacción.
  - Si falla, queda `failed` con `attempts` y `error`.
- **Orden:** las dependencias van primero (competición → temporada → equipos → estadios → jugadores → plantillas → partidos). Si un evento llega antes que su dependencia, falla y se reintenta.
- **Firma:** el comando `ingest:fixtures` firma cada evento con el mismo secreto HMAC que valida el webhook.

- **Reenvíos y reintentos** *(decisión propia)*:
  - Un `(source, external_id)` repetido solo se ignora si su estado es `processed`.
  - Si el evento está `pending` o `failed`, se vuelve a procesar e incrementa `attempts`, con un máximo de 5 intentos.
  - Reintentar consiste en volver a lanzar `ingest:fixtures`. No hay barrido automático hasta que llegue SQS.
- **Correcciones del proveedor** *(decisión propia)*: si un `match.finished` llega con otro `external_id` (una corrección), se **reemplazan** dentro de la transacción todos los eventos, alineaciones y estadísticas de ese partido. Si solo se hiciera upsert, quedarían eventos obsoletos que contradirían el marcador.
- **Dónde está la base de datos** *(decisión propia)*:
  - La ingesta escribe en el único proyecto, `uwydcurwcekjirkattyl`, que hace de `dev`, y los datos ficticios se quedan ahí.
  - Para volver a empezar, `ingest:reset` vacía `sports.*` y las filas de `ops.webhook_inbox` con `source = 'sports'`.
- **Desempate de la clasificación** *(decisión propia)*: puntos, después diferencia de goles, después goles a favor y por último nombre. Sin enfrentamiento directo.

### Zona horaria, escudos y fotos *(decisión propia)*

- **Zona horaria:** las fechas de los slugs de partido y de las páginas se calculan en `Europe/Madrid` (el plan sitúa el club en la UE).
- **Escudos:** el generador escribe los SVG ficticios en `apps/web/public/crests/{slug}.svg`, y `crest_url` guarda la ruta relativa `/crests/{slug}.svg`. Al ser archivos estáticos del front, no hace falta bucket ni subida a Storage.
- **Fotos:** los jugadores no tienen foto (`photo_url` es `null`) y el front muestra sus iniciales.

### API del BFF (solo lectura, prefijo `/v1`)

- **Endpoints:** `GET /v1/teams/own/squad`, `GET /v1/players/:slug`, `GET /v1/matches?status=&season=`, `GET /v1/matches/:season/:slug`, `GET /v1/competitions/:slug/standings`, `GET /v1/home/summary` (match strip y clasificación resumida).
- **Slug del partido:** `{local}-vs-{visitante}-{aaaa-mm-dd}` (Fase 3 de la arquitectura). El BFF lo resuelve con los slugs de los equipos y la fecha; no hace falta columna nueva.
- **Slug de la competición:** derivado de `short_name`.
- **Respuestas:** DTO definidos en `packages/types`. La documentación OpenAPI se sirve en `/docs`.

### Front

- **Cliente:** un solo cliente `lib/bff.ts`, que lee `BFF_URL` y usa `fetch` con `next: { tags, revalidate }`.
- **Revalidación:** el endpoint `POST /api/revalidate`, protegido con un secreto, llama a `revalidateTag`.
- **Componentes nuevos en `packages/ui`:**
  - `MatchCard` y `MatchStrip`;
  - `StandingsTable`, con tabla semántica, `caption` y scroll horizontal accesible en móvil;
  - `PlayerCard`, `EventTimeline`, `Lineup` y `DataUnavailable`.

### Calidad

- **BFF:** tests con Vitest, con cobertura ≥ 70 % (DoD).
  - La persistencia va detrás de una interfaz de repositorio. En la CI, los tests de ingesta e idempotencia usan un repositorio en memoria.
  - Hay una prueba de integración contra la base real, opcional y solo local: se ejecuta si existe `DATABASE_URL`. Lanza la ingesta dos veces y comprueba que el número de filas no cambia. *(Decisión propia.)*
  - Unitarios del mapeo de payloads, de la firma HMAC y de la coherencia del generador.
- **Front:** unitarios de componentes y e2e con axe en las páginas nuevas.
- **Validación manual del modelo:** después de la ingesta, unas consultas SQL de coherencia por MCP:
  - el marcador coincide con los goles de los eventos;
  - la clasificación coincide con los resultados;
  - no hay dorsales duplicados en la plantilla activa.

## Lo que queda al builder

- **Estructura interna de Nest:** módulos, nombres de DTO y organización de los handlers.
- **Versiones de NestJS y Prisma:** las compatibles con TS 6 y Node 22, comprobadas al instalar.
- **E2E en CI sin base de datos:** cómo se ejecutan, por ejemplo con un servidor mock del BFF que sirve respuestas de muestra conformes a los contratos de `packages/types`. La condición es que la CI siga en verde sin credenciales.
- **Diseño visual de los componentes:** dentro de los tokens existentes.
- **Nombres ficticios** de equipos, jugadores y estadios, y las pequeñas reglas de realismo del generador.
