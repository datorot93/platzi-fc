# Plan de ejecución y stack técnico: Platzi FC

**Documento base:** [`platzi-fc-arquitectura-web.md`](./platzi-fc-arquitectura-web.md) (sitemap, home, funcionalidades, fases de arquitectura 0–6 y backlog MoSCoW).

**Supuestos de partida:**
- Equipo de 10–12 personas (interno o de agencia) y AWS como nube principal.
- El ticketing, el e-commerce, los datos deportivos y el OTT son proveedores SaaS que se integran por API. No se desarrollan en propio.
- La construcción empieza al cerrar las 12 semanas de arquitectura y sigue el orden del backlog: **MVP → Fase 2 → Fase 3**.

---

## 0. Resumen ejecutivo

| Concepto | Valor |
|---|---|
| Objetivo | Lanzar la nueva web de Platzi FC por releases incrementales, con un ID de aficionado único y un hub de partido en tiempo real |
| Duración total | ~50 semanas: 12 de arquitectura + 2 de Sprint 0 + 36 de construcción |
| Release 1 (MVP) | Home, Equipos, Partidos (con live) y Noticias, semanas 15–30 |
| Release 2 | Platzi FC ID (SSO), Entradas/Abonos, Tienda, Socios y Club, semanas 31–42 |
| Release 3 | Platzi FC TV (OTT premium), stats avanzadas, comparador y push, semanas 43–50 |

**Decisiones clave:**
1. **Frontend Next.js con SSR/ISR** sobre CDN: SEO, rendimiento y revalidación por tipo de contenido.
2. **CMS headless (Sanity)** para todo el contenido editorial. El resto de datos viene de su fuente de verdad (proveedor deportivo, ticketing, e-commerce).
3. **BFF propio (NestJS)** como única puerta del front a los sistemas externos: contratos estables, caché y desacoplamiento de proveedores.
4. **Tiempo real con SSE + Redis pub/sub**, más simple y cacheable que WebSocket para un flujo que va del servidor al cliente.
5. **Identidad centralizada (OIDC)** desde la Release 2, con roles anónimo, registrado, socio, premium y admin.
6. **Supabase como base de datos** (PostgreSQL gestionado en la UE): seguridad por fila (RLS), backups con PITR, una rama de base de datos por PR y PostGIS. El modelo de datos está en el [Anexo A](#anexo-a-modelo-de-datos-en-supabase).

---

## 1. Stack técnico

### 1.1 Elección por capa

| Capa | Elección | Alternativa | Justificación |
|---|---|---|---|
| Frontend web | **Next.js** (App Router, SSR/ISR) + TypeScript + Tailwind CSS | Nuxt / Astro | SEO, ISR por tipo de contenido, ecosistema y talento disponible |
| Monorepo | **Turborepo + pnpm** | Nx | `apps/web`, `apps/bff`, `apps/live`, `packages/ui`, `packages/types`, `packages/config` |
| Design system | Componentes propios + **Storybook**, design tokens | — | Consistencia entre la web, el storefront y futuras apps; tests de accesibilidad por componente |
| CMS headless | **Sanity** | Contentful (enterprise) / Strapi (self-hosted) | Modelo de contenido flexible, preview en vivo, webhooks para revalidar e i18n por campo |
| BFF / API | **NestJS** (Node.js, TypeScript), REST + OpenAPI | Fastify / GraphQL | Agrega CMS, datos deportivos, ticketing y e-commerce; aplica caché y control de acceso |
| Base de datos | **Supabase** (PostgreSQL gestionado, región UE) + **Prisma** como cliente vía Supavisor | AWS Aurora PostgreSQL | Postgres gestionado con RLS, PITR, branching por PR, Storage y PostGIS. Guarda los dominios de la Fase 5: datos deportivos, usuarios, referencias comerciales y control de acceso al vídeo ([Anexo A](#anexo-a-modelo-de-datos-en-supabase)) |
| Caché | **Redis** (ElastiCache) | — | Caché de respuestas del BFF, clasificaciones y sesiones; pub/sub del live |
| Colas / jobs | **SQS + workers** (BullMQ para jobs internos) | — | Ingesta de webhooks del proveedor, sincronizaciones y emails |
| Tiempo real | Servicio `live` con **SSE** + Redis pub/sub | Ably / Pusher (gestionado) | Minuto a minuto, marcador y eventos; escala horizontal sin estado |
| Datos deportivos | **Sportmonks** (MVP) → **Opta / Stats Perform** (escala) | — | Coste razonable para arrancar; capa de adaptadores en el BFF para poder cambiar |
| Identidad (Platzi FC ID) | **Auth0** (o Keycloak gestionado), OIDC/OAuth2 | AWS Cognito | SSO compartido por web, tienda, ticketing y app; MFA, social login y RGPD |
| Búsqueda | **Algolia** | Meilisearch | Full-text con facetas, sinónimos e i18n; indexado desde los webhooks del CMS |
| Vídeo / OTT | **Mux** (VOD + live) con DRM | JW Player / AWS IVS | Reproductor, analítica de vídeo y tokens firmados para el paywall |
| Tienda | **Shopify Plus** headless (storefront en Next.js o Hydrogen) en `tienda.` | Salesforce Commerce | Catálogo, variantes, stock multi-almacén y checkout robusto |
| Ticketing | **Secutix / Ticketmaster** vía API + **Queue-it** | Desarrollo propio (descartado) | Mapa de asientos, abonos, reventa y wallet; cola virtual para partidos de alta demanda |
| Pagos | **Adyen** (o Stripe) | — | 3DS2, multi-moneda y métodos locales |
| CRM / email / push | **HubSpot** o Salesforce + **OneSignal / FCM** | Braze | Segmentación por preferencias y consentimientos |
| Hosting front | **Vercel** | AWS (CloudFront + ECS) | ISR nativo y previews por PR |
| Hosting backend | **AWS ECS Fargate** (BFF, live, workers) | EKS | Contenedores sin gestionar nodos y autoescalado por métricas |
| CDN / WAF | **Cloudflare** | CloudFront + AWS WAF | Caché en el edge, protección DDoS y bot management en día de partido y venta de entradas |
| IaC / CI/CD | **Terraform** + **GitHub Actions** | Pulumi | Entornos dev, staging y prod reproducibles; pipeline con tests y despliegue |
| Observabilidad | **Datadog** (APM, logs, RUM) + **Sentry** | Grafana stack | Trazas extremo a extremo y alertas por SLO |
| Analítica / consentimiento | **GA4** + **GTM server-side** + **OneTrust** | Cookiebot | Medición conforme a RGPD |
| Testing | **Vitest**, **Playwright**, **Pact**, **k6**, **axe-core** | — | Unitarios, e2e, contratos con proveedores, carga y accesibilidad |

### 1.2 Diagrama de arquitectura

```
                       ┌──────────────────────────────┐
  Navegador / App ───► │  Cloudflare (CDN + WAF)      │
                       └──────────────┬───────────────┘
                                      │
              ┌───────────────────────┼─────────────────────────┐
              ▼                       ▼                         ▼
   ┌────────────────────┐  ┌──────────────────────┐  ┌──────────────────────┐
   │ Next.js (Vercel)   │  │ Live service (SSE)   │  │ tienda.platzifc.com  │
   │ SSR / ISR / RSC    │  │ ECS + Redis pub/sub  │  │ Shopify Plus         │
   └─────────┬──────────┘  └──────────▲───────────┘  └──────────────────────┘
             │                        │
             ▼                        │ eventos
   ┌───────────────────────────────────┴──────────────────────────────┐
   │ BFF / API Gateway (NestJS, ECS)  ── Auth: Platzi FC ID (OIDC)     │
   │  adaptadores: CMS · Deportivo · Ticketing · Commerce · OTT · CRM  │
   └──┬──────────┬───────────┬───────────┬───────────┬─────────────┬──┘
      ▼          ▼           ▼           ▼           ▼             ▼
   Sanity   Supabase      Redis     Sportmonks/   Secutix +     Mux · Algolia
   (CMS)    (Postgres)   (caché)    Opta (API +   Queue-it      HubSpot · Adyen
                                    webhooks→SQS→workers)
```

### 1.3 Estrategia de caché por capa

| Contenido | Edge (CDN) | Next.js | BFF / Redis | Invalidación |
|---|---|---|---|---|
| Páginas estáticas (club, historia, legal) | Horas | ISR, 24 h | — | Webhook del CMS → `revalidateTag` |
| Noticias y multimedia | 1–5 min | ISR bajo demanda | 5 min | Webhook del CMS al publicar |
| Plantilla y fichas | 15 min | ISR, 1 h | 15 min | Webhook del proveedor o del CMS |
| Calendario y clasificación | 1 min | ISR, 60 s | 60 s | Al terminar cada partido |
| Live (marcador, eventos) | Sin caché | Cliente SSE | Pub/sub | Push en tiempo real |
| Área privada, carrito y entradas | Sin caché (`private`) | Dinámico | Por usuario | — |

---

## 2. Equipo y roles

| Rol | Nº | Responsabilidad principal |
|---|---|---|
| Product Owner / PM | 1 | Backlog, prioridades, stakeholders del club |
| Tech Lead / Arquitecto | 1 | Decisiones técnicas, contratos de API, revisión de código |
| Frontend | 3–4 | Next.js, design system, accesibilidad, rendimiento |
| Backend | 2 | BFF, integraciones, base de datos, servicio live |
| DevOps / SRE | 1 | IaC, CI/CD, observabilidad, pruebas de carga, guardias en día de partido |
| QA | 1 | Estrategia de tests, e2e, regresión, UAT |
| UX/UI | 1 | Diseño de alta fidelidad sobre los wireframes de la arquitectura |
| Content / editorial | 1 | Migración de contenido, guía editorial del CMS |

**RACI resumida:**

| Actividad | PO | Tech Lead | Dev | DevOps | QA | UX |
|---|---|---|---|---|---|---|
| Priorización del backlog | **A/R** | C | I | I | I | C |
| Decisiones de stack e integraciones | C | **A/R** | C | C | I | I |
| Desarrollo de features | A | C | **R** | I | C | C |
| Infraestructura y despliegues | I | A | C | **R** | I | — |
| Calidad y criterios de aceptación | A | C | C | I | **R** | C |
| Go-live | **A** | R | R | R | R | I |

---

## 3. Metodología de trabajo

- **Scrum con sprints de 2 semanas**: planning, daily, review con stakeholders del club y retro.
- **Git**: trunk-based con ramas cortas, PR con al menos 1 revisión, feature flags (Vercel Flags o LaunchDarkly) para ocultar lo que aún no está terminado.
- **Entornos**: `preview` (por PR), `dev`, `staging` (proveedores en sandbox y datos realistas) y `prod`.
- **Definition of Ready**: historia con criterios de aceptación, diseño aprobado, contrato de API definido y dependencias externas resueltas.
- **Definition of Done**:
  - Tests unitarios y e2e de los flujos críticos en verde; cobertura ≥ 70 % en el BFF.
  - Sin errores de axe-core (WCAG 2.2 AA).
  - Lighthouse ≥ 90 en rendimiento, accesibilidad y SEO en las plantillas afectadas.
  - Textos i18n (es/en), métricas y logs instrumentados.
  - Desplegado en staging y validado por QA y el PO.

---

## 4. Plan de ejecución por releases

### Sprint 0: Fundaciones (semanas 13–14)
- Monorepo (Turborepo), linters, convenciones y plantillas de PR.
- Terraform: VPC, ECS, ElastiCache, SQS; proyectos de Vercel, Cloudflare y Supabase (provider oficial).
- Supabase: un proyecto por entorno en la UE, extensiones, esquemas `sports`, `fans`, `commerce`, `media` y `ops`, migraciones con la CLI en `supabase/migrations` y branching ligado a los PR.
- CI/CD en GitHub Actions: lint, tests, build, previews y despliegue a dev y staging.
- Sanity: proyecto, esquemas base (`Equipo`, `Jugador`, `Noticia`, `PáginaEstática`) e i18n.
- Design tokens, Storybook y layout global (header, mega-menú, footer).
- Contratos con proveedores y credenciales de sandbox (datos deportivos, Algolia, Mux).
- **Salida:** un "hola mundo" desplegado en los 3 entornos con observabilidad activa.

### Release 1: MVP (sprints 1–8, semanas 15–30)

| Sprint | Semanas | Alcance |
|---|---|---|
| 1 | 15–16 | Design system (componentes base), layout, i18n `/es` `/en`, modelo de contenido completo en el CMS |
| 2 | 17–18 | BFF: adaptador deportivo, ingesta por webhooks → `ops.webhook_inbox` → SQS → Supabase; esquema `sports` (competiciones, temporadas, equipos, jugadores, partidos, eventos, clasificación) con RLS de lectura pública |
| 3 | 19–20 | Equipos: listado de plantilla con filtros, ficha de jugador, cuerpo técnico, lesionados |
| 4 | 21–22 | Partidos: calendario (exportación iCal), resultados, clasificación, Match Center (previa, crónica, alineaciones) |
| 5 | 23–24 | Servicio live (SSE), pestaña en vivo, match strip de la home con estados pre/live/post |
| 6 | 25–26 | Noticias (listados, artículo con embeds), multimedia básica (vídeos y galerías con Mux), contenido relacionado |
| 7 | 27–28 | Home completa (bloques 0–15 sin los comerciales de R2), búsqueda Algolia, SEO (sitemap.xml, hreflang, canonicals), redirecciones 301 |
| 8 | 29–30 | Hardening: pruebas de carga, pentest, accesibilidad, migración de contenido, UAT y **go-live** |

**Dependencias:** contrato con el proveedor de datos firmado antes del sprint 2 y contenido migrado antes del sprint 8.

**Criterios de salida:** flujos "ver resultado", "encontrar jugador" y "leer noticia" validados con usuarios; carga de 10× el tráfico medio superada; 0 bugs críticos.

### Release 2: Cuenta, entradas y tienda (sprints 9–14, semanas 31–42)

| Sprint | Semanas | Alcance |
|---|---|---|
| 9 | 31–32 | Platzi FC ID: Auth0 (OIDC) integrado en Supabase como proveedor de auth externo, registro, login social, `cuenta.platzifc.com`, esquema `fans` (perfiles y roles) y políticas RLS |
| 10 | 33–34 | Mi cuenta: perfil, preferencias, consentimientos (RGPD), integración con el CRM y la newsletter |
| 11 | 35–36 | Entradas: integración con ticketing, venta por partido, mapa de estadio, Queue-it, wallet Apple/Google |
| 12 | 37–38 | Abonos: tipos, renovación, cesión y reventa; mis entradas y mi abono; tour y museo |
| 13 | 39–40 | Tienda headless: catálogo, PDP, personalización de camiseta, carrito y checkout Shopify + Adyen con SSO |
| 14 | 41–42 | Socios y peñas (mapa geolocalizado), Club/Historia/Palmarés, banners comerciales en la home, hardening y **go-live** |

**Dependencias:** sandbox de ticketing y de Shopify disponibles en el sprint 9; textos legales y RGPD aprobados por el club.

**Criterios de salida:** flujos "comprar entrada" y "comprar camiseta" completos en staging con pagos reales de prueba; simulacro de venta de alta demanda con la cola virtual.

### Release 3: Premium y engagement (sprints 15–18, semanas 43–50)

| Sprint | Semanas | Alcance |
|---|---|---|
| 15 | 43–44 | Platzi FC TV: catálogo OTT, DRM, tokens firmados, paywall por rol (premium/socio) |
| 16 | 45–46 | Stats avanzadas: líderes, históricos, mapa de tiros en el Match Center |
| 17 | 47–48 | Comparador de jugadores, notificaciones push segmentadas (goles, alineaciones, venta de entradas) |
| 18 | 49–50 | Optimización, pruebas finales y **go-live** de la R3 |

**Dependencias:** acuerdo de derechos de vídeo y contrato de datos avanzados (Opta/Stats Perform) antes del sprint 15.

---

## 5. Hitos y cronograma

| Hito | Semana | Entregable |
|---|---|---|
| M0: Kickoff | 1 | Arranque de la arquitectura (Fase 0) |
| M1: Arquitectura cerrada | 12 | Sitemap, modelo de contenidos, ERD, catálogo de URLs y backlog |
| M2: Fundaciones listas | 14 | Entornos, CI/CD, CMS y design system base |
| M3: Go-live MVP | 30 | Release 1 en producción |
| M4: Go-live R2 | 42 | SSO, entradas, abonos y tienda |
| M5: Go-live R3 | 50 | OTT premium, stats avanzadas y push |

```mermaid
gantt
    title Platzi FC - Roadmap (fechas ilustrativas)
    dateFormat  YYYY-MM-DD
    axisFormat  %b %Y
    section Arquitectura
    Fases 0-6 (descubrimiento a validación) :arq, 2027-01-04, 84d
    section Construcción
    Sprint 0 - Fundaciones                  :s0, after arq, 14d
    Release 1 - MVP                         :r1, after s0, 112d
    Release 2 - Cuenta, entradas y tienda   :r2, after r1, 84d
    Release 3 - Premium y engagement        :r3, after r2, 56d
    section Hitos
    Go-live MVP                             :milestone, after r1, 0d
    Go-live R2                              :milestone, after r2, 0d
    Go-live R3                              :milestone, after r3, 0d
```

---

## 6. Calidad, seguridad y rendimiento

**Rendimiento**
- Core Web Vitals (p75 en móvil): LCP < 2,5 s, INP < 200 ms, CLS < 0,1.
- Presupuesto de JS por página ≤ 170 KB gzip y uso de React Server Components por defecto.
- Pruebas de carga con k6 antes de cada go-live: picos de **10×** el tráfico medio en el live y **20×** en la apertura de venta de entradas.

**Disponibilidad**
- SLO del 99,9 % mensual (99,95 % en ventanas de partido).
- Autoescalado del BFF y del servicio live y modo degradado: si el proveedor cae, se sirve la última caché válida.
- Supabase con PITR y réplica de lectura para los días de partido; RPO ≤ 15 min y RTO ≤ 1 h.

**Seguridad**
- OWASP ASVS nivel 2, WAF y bot management en Cloudflare, rate limiting en el BFF.
- Secretos en AWS Secrets Manager y escaneo de dependencias (Dependabot, Snyk).
- Pentest externo antes de la R1 y la R2 (pagos y datos personales).
- PCI DSS delegado en Shopify y Adyen: ningún dato de tarjeta pasa por sistemas propios.

**Privacidad y accesibilidad**
- RGPD: gestor de consentimiento, registro de consentimientos en la base de datos, derechos ARCO desde Mi cuenta.
- WCAG 2.2 AA verificado con axe-core en la CI y con auditoría manual por release.

---

## 7. Migración y go-live

1. **Migración de contenido:** scripts de extracción, transformación y carga a Sanity según la auditoría de la Fase 1 (conservar, migrar o eliminar), con validación editorial por muestreo.
2. **Redirecciones:** mapa de URLs antiguas a nuevas (301) cargado en Cloudflare o en el middleware de Next.js, con pruebas automáticas de cada redirección.
3. **Content freeze** de 48 h antes del go-live y sincronización final.
4. **Lanzamiento gradual:** canary del 5 % → 25 % → 100 % con feature flags, en semana sin partido en casa.
5. **Runbook de día de partido:** guardias, dashboards, umbrales de alerta y procedimiento de modo degradado.
6. **Rollback:** despliegues inmutables en Vercel y ECS (rollback en menos de 5 min) y migraciones de base de datos compatibles hacia atrás.
7. **Hypercare** de 2 semanas tras cada go-live.

---

## 8. Riesgos y mitigaciones

| Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|
| Picos de tráfico en día de partido o venta de entradas | Alta | Alto | CDN agresiva, Queue-it, autoescalado, pruebas de carga y modo degradado |
| Caída o latencia del proveedor de datos deportivos | Media | Alto | Caché local en Supabase y Redis, adaptador desacoplado y proveedor secundario identificado |
| Saturación de conexiones o de cómputo en Supabase en picos | Media | Alto | Supavisor en modo transacción, réplica de lectura, caché en Redis y CDN delante, cómputo dimensionado con k6 |
| Retraso en la integración del ticketing | Alta | Alto | Sandbox desde el Sprint 0, contratos Pact y flag para seguir con el enlace a la web actual de venta |
| Coste de las licencias (datos, OTT, CMS) por encima de lo previsto | Media | Medio | Arrancar con Sportmonks y planes medios, revisar en cada release |
| Alcance creciente por peticiones del club | Alta | Medio | PO único, backlog MoSCoW y cambios solo entre releases |
| Pérdida de SEO tras la migración | Media | Alto | Mapa de 301 completo, monitorización en Search Console y lanzamiento gradual |
| Incumplimiento RGPD | Baja | Alto | Privacy by design, DPO en las revisiones y registro de consentimientos |

---

## 9. KPIs de éxito

| KPI | Objetivo a 6 meses del go-live |
|---|---|
| LCP p75 en móvil | < 2,5 s |
| Disponibilidad en ventanas de partido | ≥ 99,95 % |
| Usuarios registrados en Platzi FC ID | +30 % frente a la base actual |
| Conversión de la venta de entradas online | +15 % |
| Conversión de la tienda | ≥ 2 % |
| Usuarios activos mensuales (MAU) | +25 % |
| Tiempo medio en el Match Center durante el live | ≥ 8 min |
| Tráfico orgánico | Sin caída > 5 % tras la migración |

---

## 10. Próximos pasos inmediatos

1. Validar este stack con el club (TI, comercial, comunicación) y cerrar las alternativas pendientes: Sanity o Contentful, Auth0, Keycloak o Supabase Auth. Elegir el plan de Supabase (Team o Enterprise) y la región UE.
2. Pedir ofertas y accesos de sandbox a los proveedores: datos deportivos, ticketing, Shopify Plus y Mux.
3. Confirmar el equipo y su composición (interno, agencia o mixto) y el presupuesto por release.
4. Preparar el backlog del Sprint 0 y de los sprints 1–2 con criterios de aceptación.
5. Fijar la fecha objetivo del go-live MVP, evitando el inicio de temporada y los partidos de alta demanda.

---

## Anexo A. Modelo de datos en Supabase

### A.1 Principios

- **Un proyecto de Supabase por entorno** (`dev`, `staging`, `prod`) en una región de la UE (Frankfurt o Irlanda) por RGPD. Las previews usan **Supabase Branching**: cada PR tiene su base de datos efímera con las migraciones aplicadas y datos semilla.
- **Qué vive en la base de datos y qué no:** el contenido editorial (noticias, biografías, páginas del club) vive en Sanity y se referencia con `sanity_id`. Supabase guarda los datos deportivos normalizados (copia del proveedor), los usuarios y sus preferencias, las referencias comerciales y el control de acceso al vídeo. **Nunca guarda datos de tarjeta.**
- **Migraciones en SQL** con la CLI de Supabase (`supabase/migrations`) como única fuente de verdad, porque RLS, funciones y triggers son SQL. Prisma se usa solo como cliente tipado en el BFF (`prisma db pull`) y los tipos de `supabase gen types` se publican en `packages/types`.
- **Un esquema de Postgres por dominio:** `sports`, `fans`, `commerce`, `media` y `ops`. El front no habla con la base de datos: el BFF y los workers conectan por **Supavisor** en modo transacción. La Data API solo expone lo imprescindible.
- **Convenciones:**
  - Claves primarias `uuid` (`gen_random_uuid()`), y `provider_id` único en toda entidad que viene de un proveedor, para hacer upserts idempotentes.
  - `created_at` y `updated_at` como `timestamptz`, con trigger.
  - Nombres en snake_case e inglés.
  - Enums de Postgres para los estados y `jsonb` solo para payloads variables del proveedor.
  - Importes en céntimos (`integer`) con `currency char(3)`.
- **Extensiones:** `postgis` (mapa de peñas), `pg_cron` (refrescos y purgas), `citext`, `pg_stat_statements`.

### A.2 Diagrama entidad-relación (entidades principales)

```mermaid
erDiagram
    competitions ||--o{ seasons : tiene
    seasons ||--o{ matches : agrupa
    seasons ||--o{ standings : tiene
    teams ||--o{ standings : ocupa
    teams ||--o{ squad_memberships : forma
    players ||--o{ squad_memberships : pertenece
    seasons ||--o{ squad_memberships : en
    teams ||--o{ matches : "local / visitante"
    venues ||--o{ matches : acoge
    matches ||--o{ match_events : genera
    matches ||--o{ lineups : tiene
    players ||--o{ lineups : juega
    players ||--o{ match_events : protagoniza
    matches ||--o{ player_match_stats : registra
    players ||--o{ injuries : sufre

    profiles ||--o{ user_roles : tiene
    profiles ||--o{ consents : otorga
    profiles ||--o| memberships : "es socio"
    profiles ||--o{ notification_preferences : configura
    profiles ||--o{ ticket_orders : compra
    ticket_orders ||--o{ tickets : contiene
    matches ||--o{ tickets : para
    profiles ||--o{ season_tickets : posee
    season_tickets ||--o{ seat_releases : cede
    profiles ||--o{ subscriptions : suscribe
    profiles ||--o{ watch_progress : ve
    videos ||--o{ watch_progress : registra
    matches ||--o{ videos : relaciona
```

### A.3 Tablas por esquema

#### `sports`: datos deportivos (Release 1, ampliado en la 3)

La escriben solo los workers de ingesta y la lectura es pública.

| Tabla | Columnas principales | Notas |
|---|---|---|
| `competitions` | `id`, `provider_id`, `name`, `short_name`, `type` (`league`, `cup`, `international`, `friendly`), `country_code`, `logo_url` | |
| `seasons` | `id`, `competition_id`, `name` ("2027/28"), `starts_on`, `ends_on`, `is_current` | Índice único parcial: una sola temporada actual por competición |
| `teams` | `id`, `provider_id`, `name`, `short_name`, `slug`, `crest_url`, `is_own_club`, `squad` (`first_team`, `women`, `b_team`, `academy`) | `is_own_club` marca los equipos de Platzi FC frente a los rivales |
| `venues` | `id`, `provider_id`, `name`, `city`, `capacity`, `location geography(Point)` | |
| `players` | `id`, `provider_id`, `slug` (único), `first_name`, `last_name`, `known_as`, `birth_date`, `nationality_code`, `height_cm`, `weight_kg`, `preferred_foot`, `position` (`goalkeeper`, `defender`, `midfielder`, `forward`), `photo_url`, `sanity_id` | La biografía y las galerías están en Sanity |
| `staff` | `id`, `team_id`, `full_name`, `role` (`head_coach`, `assistant_coach`, `goalkeeper_coach`, `physio`…), `photo_url`, `since` | Cuerpo técnico |
| `squad_memberships` | `id`, `player_id`, `team_id`, `season_id`, `shirt_number`, `status` (`active`, `loaned_out`, `left`), `joined_on`, `left_on` | Plantilla por temporada. Único `(team_id, season_id, shirt_number)` si está activo |
| `injuries` | `id`, `player_id`, `description`, `started_on`, `expected_return_on`, `resolved_on` | Lesionados: `resolved_on is null` |
| `matches` | `id`, `provider_id`, `competition_id`, `season_id`, `round`, `home_team_id`, `away_team_id`, `venue_id`, `kickoff_at`, `status` (`scheduled`, `live`, `half_time`, `finished`, `postponed`, `cancelled`), `minute`, `home_score`, `away_score`, `home_penalties`, `away_penalties`, `attendance`, `referee`, `sanity_preview_id`, `sanity_report_id`, `ticketing_event_id`, `tickets_on_sale_at` | Calendario, resultados y Match Center. Índices en `kickoff_at` y `(season_id, status)` |
| `match_events` | `id`, `match_id`, `provider_event_id` (único), `period`, `minute`, `extra_minute`, `type` (`goal`, `own_goal`, `penalty_goal`, `penalty_missed`, `yellow_card`, `red_card`, `substitution`, `var`), `team_id`, `player_id`, `related_player_id`, `detail jsonb` | Minuto a minuto. Índice `(match_id, minute)` |
| `lineups` | PK `(match_id, player_id)`, `team_id`, `is_starter`, `position_label`, `shirt_number`, `grid_position`, `is_captain` | Alineaciones |
| `match_team_stats` | PK `(match_id, team_id)`, `formation`, `possession_pct`, `shots`, `shots_on_target`, `corners`, `fouls`, `offsides`, `extra jsonb` | Estadísticas del partido |
| `standings` | PK `(season_id, group_name, team_id)`, `position`, `played`, `won`, `drawn`, `lost`, `goals_for`, `goals_against`, `goal_diff` (columna generada), `points`, `form` ("WWDLW") | Clasificación, recalculada al terminar cada partido |
| `player_match_stats` (R3) | PK `(match_id, player_id)`, `team_id`, `minutes_played`, `goals`, `assists`, `shots`, `passes`, `pass_accuracy_pct`, `tackles`, `rating`, `xg`, `extra jsonb` | Base de las stats avanzadas |
| `shots` (R3) | `id`, `match_id`, `player_id`, `team_id`, `minute`, `x`, `y` (0–100), `xg`, `outcome` (`goal`, `saved`, `off_target`, `blocked`, `post`), `body_part` | Mapa de tiros |
| `player_season_stats` (R3) | Vista materializada sobre `player_match_stats`, agregada por jugador y temporada | Líderes y comparador. `pg_cron` la refresca al terminar cada partido |

#### `fans`: identidad y preferencias (Release 2)

| Tabla | Columnas principales | Notas |
|---|---|---|
| `profiles` | `id`, `auth_sub` (único, el `sub` de Auth0), `email citext` (único), `first_name`, `last_name`, `display_name`, `birth_date`, `country_code`, `postal_code`, `locale` (`es`, `en`), `avatar_path`, `favorite_player_id`, `deleted_at` | Un registro por Platzi FC ID. El avatar va en Supabase Storage |
| `user_roles` | PK `(user_id, role)`, `role` (`registered`, `member`, `premium`, `editor`, `admin`), `source`, `granted_at`, `expires_at` | Un usuario puede tener varios roles. "Anónimo" no se guarda: es la ausencia de sesión |
| `memberships` | `id`, `user_id`, `member_number` (único), `type` (`adult`, `junior`, `senior`, `international`), `status`, `valid_from`, `valid_to`, `provider_ref` | Socios. Al activarse, concede el rol `member` |
| `consents` | `id`, `user_id`, `purpose` (`terms`, `privacy`, `marketing_email`, `marketing_push`, `profiling`, `third_parties`), `granted`, `policy_version`, `source` (`web`, `app`, `shop`), `ip_hash`, `created_at` | **Solo inserción**, como prueba ante RGPD. La vista `current_consents` da el estado vigente por propósito |
| `notification_preferences` | PK `(user_id, topic, channel)`, `topic` (`goals`, `lineups`, `ticket_sales`, `news`, `shop`), `channel` (`push`, `email`), `enabled` | Segmentación del CRM y del push |
| `devices` (R3) | `id`, `user_id`, `onesignal_subscription_id` (único), `platform` (`web`, `ios`, `android`), `last_seen_at` | Destinos del push |
| `supporter_clubs` | `id`, `name`, `slug`, `city`, `country_code`, `location geography(Point, 4326)`, `founded_year`, `contact_email`, `website`, `logo_path`, `is_active` | Peñas. Índice GiST en `location` para buscar "peñas cerca de mí". Lectura pública |

#### `commerce`: referencias de entradas, tienda y suscripciones (Release 2)

La fuente de verdad sigue en el ticketing, Shopify y Adyen. Aquí se guarda una copia con lo que necesitan las páginas de "Mi cuenta", y los workers la actualizan desde los webhooks.

| Tabla | Columnas principales | Notas |
|---|---|---|
| `shop_customers` | PK `user_id`, `shopify_customer_id` (único), `linked_at` | Vincula el Platzi FC ID con la cuenta de Shopify |
| `ticket_orders` | `id`, `user_id`, `provider_order_id` (único), `product_type` (`match`, `season_ticket`, `tour`, `museum`), `match_id` (opcional), `status` (`pending`, `paid`, `cancelled`, `refunded`), `total_cents`, `currency`, `purchased_at` | Mis compras |
| `tickets` | `id`, `order_id`, `user_id` (titular actual), `match_id`, `sector`, `row`, `seat`, `barcode_hash`, `wallet_pass_url`, `status` (`valid`, `transferred`, `resold`, `used`, `cancelled`) | Mis entradas, con el pase de wallet |
| `season_tickets` | `id`, `user_id`, `season_id`, `provider_ref` (único), `type`, `sector`, `row`, `seat`, `status` (`active`, `pending_renewal`, `renewed`, `cancelled`), `renewal_deadline` | Mi abono |
| `seat_releases` | `id`, `season_ticket_id`, `match_id`, `type` (`transfer`, `resale`), `to_email`, `to_user_id`, `status`, `created_at` | Cesión y reventa del asiento para un partido |
| `subscriptions` (R3) | `id`, `user_id`, `plan` (`monthly`, `annual`), `status` (`trialing`, `active`, `past_due`, `cancelled`), `adyen_recurring_ref`, `current_period_end`, `cancelled_at` | Platzi FC TV premium. Al activarse, concede el rol `premium` |

#### `media`: control de acceso al vídeo (Release 1, ampliado en la 3)

| Tabla | Columnas principales | Notas |
|---|---|---|
| `videos` | `id`, `mux_asset_id` (único), `mux_playback_id`, `sanity_id`, `match_id` (opcional), `access_level` (`free`, `registered`, `member`, `premium`), `duration_s`, `published_at` | Título y descripción están en Sanity. Esta tabla decide quién recibe el token firmado de Mux. En la R1 todo es `free` |
| `live_streams` (R3) | `id`, `mux_live_stream_id`, `match_id`, `access_level`, `starts_at`, `status` | Directos de Platzi FC TV |
| `watch_progress` (R3) | PK `(user_id, video_id)`, `position_s`, `completed`, `updated_at` | "Seguir viendo" |

#### `ops`: operación (Sprint 0)

| Tabla | Columnas principales | Notas |
|---|---|---|
| `webhook_inbox` | `id`, `source` (`sports`, `ticketing`, `shopify`, `mux`, `adyen`, `sanity`), `event_type`, `external_id`, `payload jsonb`, `status`, `attempts`, `error`, `received_at`, `processed_at` | Único `(source, external_id)`: garantiza que ningún evento se procesa dos veces. `pg_cron` purga los de más de 90 días |
| `redirects` | PK `from_path`, `to_path`, `status_code` (301, 302), `hits` | Mapa de URLs de la migración. El BFF lo publica en Cloudflare o en el middleware de Next.js |
| `audit_log` | `id`, `actor_id`, `action`, `entity`, `entity_id`, `diff jsonb`, `created_at` | Cambios de roles, consentimientos y datos de cuenta |

### A.4 Seguridad: RLS e identidad

RLS está activado en **todas** las tablas, también en las que solo usa el BFF. Es una defensa en profundidad por si alguna se expone por error.

| Datos | `anon` | `authenticated` | `service_role` (BFF y workers) |
|---|---|---|---|
| `sports.*`, `media.videos`, `fans.supporter_clubs` | Lectura | Lectura | Todo |
| `fans.profiles`, `notification_preferences`, `devices`, `media.watch_progress` | — | Leer y editar sus propias filas | Todo |
| `fans.consents` | — | Leer las suyas e insertar (sin editar ni borrar) | Todo |
| `fans.user_roles`, `memberships`, `commerce.*` | — | Leer sus propias filas | Todo (lo escriben los workers) |
| `ops.*` | — | — | Todo |

**Auth0 como proveedor de autenticación externo de Supabase:** Supabase valida el JWT de Auth0 y las políticas identifican al usuario por `auth.jwt() ->> 'sub'`:

```sql
create function fans.current_profile_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from fans.profiles where auth_sub = (auth.jwt() ->> 'sub')
$$;

alter table fans.profiles enable row level security;

create policy "perfil propio: lectura" on fans.profiles
  for select to authenticated
  using (id = (select fans.current_profile_id()));

create policy "perfil propio: edición" on fans.profiles
  for update to authenticated
  using (id = (select fans.current_profile_id()))
  with check (id = (select fans.current_profile_id()));

alter table sports.matches enable row level security;

create policy "lectura pública" on sports.matches
  for select to anon, authenticated using (true);
```

> **Alternativa:** Supabase Auth podría sustituir a Auth0. Ofrece `auth.uid()` nativo, políticas más simples y menos coste. A cambio, el SSO con la tienda, el ticketing y la app requiere más trabajo y hay menos funciones enterprise. Se decide al validar el stack (sección 10).

### A.5 Flujos de datos

1. **Ingesta deportiva:**
   - El webhook del proveedor llega al BFF, que valida la firma.
   - El evento se guarda en `ops.webhook_inbox` y se encola en SQS.
   - El worker hace upsert por `provider_id` en `sports.*`, publica en Redis pub/sub para el live y lanza `revalidateTag` en Next.js.
2. **Fin de partido:** cuando `matches.status` pasa a `finished`, se recalcula `standings` (o se toma del proveedor) y se refresca `player_season_stats`.
3. **Comercio:** los webhooks de ticketing, Shopify y Adyen actualizan `commerce.*` y, según el caso, conceden o revocan los roles `member` y `premium` en `user_roles`.
4. **Derecho de supresión (RGPD):**
   - Se anonimiza `profiles` (`deleted_at` con fecha y datos personales a `null`).
   - Se borran `devices`, `notification_preferences` y `watch_progress`.
   - `consents` y los pedidos se conservan por obligación legal, ya sin datos identificables.

### A.6 Operación

- **Plan Team o Enterprise**: SLA, SOC 2 y soporte. PITR activado, y réplica de lectura para el tráfico de lectura del BFF en día de partido. El cómputo se dimensiona con las pruebas de k6.
- **Conexiones**: el BFF y los workers usan Supavisor (modo transacción, puerto 6543). La conexión directa queda solo para migraciones.
- **Storage**: bucket `avatars` privado (RLS por usuario) y bucket `supporter-clubs` público.
- **CI**: `supabase db lint` y los advisors de seguridad y rendimiento en cada PR. Las migraciones se aplican a staging y después a prod desde GitHub Actions.
- **Observabilidad**: el endpoint de métricas de Supabase (Prometheus) se envía a Datadog, con alertas por conexiones, CPU y consultas lentas.

### A.7 Despliegue del modelo por release

| Etapa | Esquemas y tablas |
|---|---|
| Sprint 0 | Proyectos, extensiones, esquemas vacíos y `ops.*` |
| Release 1 | `sports.*` excepto `player_match_stats`, `shots` y `player_season_stats`; `media.videos`; datos de `ops.redirects` |
| Release 2 | `fans.*` excepto `devices`; `commerce.*` excepto `subscriptions`; bucket `avatars` |
| Release 3 | `sports.player_match_stats`, `shots` y `player_season_stats`; `media.live_streams` y `watch_progress`; `commerce.subscriptions`; `fans.devices` |
