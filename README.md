# Platzi FC: web

Monorepo de la web de Platzi FC: front-end (Next.js) y BFF (NestJS). Diseño y plan en [`plan-cc.md`](./plan-cc.md), [`platzi-fc-arquitectura-web.md`](./platzi-fc-arquitectura-web.md) y [`docs/superpowers/`](./docs/superpowers/).

## Requisitos

- Node 22 (ver `.nvmrc`; recomendado ≥ 22.13).
- pnpm vía corepack: `npm i -g corepack@latest && corepack enable`.

## Puesta en marcha

```bash
pnpm install
pnpm dev                      # http://localhost:3000 → /es
pnpm --filter @platzifc/ui storybook   # http://localhost:6006
```

## Arrancar con datos

El front solo lee datos del BFF (`apps/bff`), y el BFF los lee de Supabase. Los datos son una temporada ficticia (Liga Nacional 2026/27) que entra por la misma ingesta que usará el proveedor real.

1. Copia `apps/bff/.env.example` a `apps/bff/.env` y rellena:
   - `DATABASE_URL`: Supavisor en modo transacción (puerto 6543), desde Dashboard → Connect → Transaction pooler.
   - `DIRECT_URL`: lo mismo con el puerto 5432 (solo para `prisma db pull`).
   - `WEBHOOK_SECRET` y `REVALIDATE_SECRET`: cualquier cadena aleatoria (`openssl rand -hex 32`).
2. Copia `apps/web/.env.example` a `apps/web/.env.local` con el mismo `REVALIDATE_SECRET`.
3. Arranca todo y carga la temporada (con el BFF en marcha):

```bash
pnpm dev                                        # web en :3000 y BFF en :4000 (OpenAPI en /docs)
pnpm --filter @platzifc/bff ingest:fixtures     # idempotente: repetirlo no cambia nada
```

Para empezar de cero: `pnpm --filter @platzifc/bff ingest:reset -- --yes`.

## Scripts (raíz, vía Turborepo)

| Script | Qué hace |
|---|---|
| `pnpm dev` | Next.js y el BFF en modo desarrollo |
| `pnpm build` | Build de producción |
| `pnpm lint` | ESLint (incluye jsx-a11y) |
| `pnpm typecheck` | TypeScript estricto |
| `pnpm test` | Tests unitarios (Vitest) |
| `pnpm test:e2e` | E2E + accesibilidad con axe (Playwright, escritorio y móvil) |

## Estructura

```
apps/bff            BFF NestJS + Prisma: ingesta del proveedor deportivo y API /v1
  fixtures/                  temporada ficticia generada (pnpm --filter @platzifc/bff fixtures:generate)
apps/web            Next.js (App Router) + next-intl + Tailwind
  src/config/sitemap.ts      árbol del sitemap: única fuente de header, footer, migas y rutas
  src/app/[locale]/[...path] página vacía para cualquier ruta del sitemap sin página propia
  src/lib/bff.ts             cliente del BFF (única fuente de datos del front)
  e2e/mock-bff/              BFF falso para los e2e (la CI no necesita base de datos)
  messages/{es,en}.json      textos por idioma
packages/ui         design tokens (theme.css) y componentes, con Storybook
packages/types      tipos compartidos (Locale, NavLink…) y contratos de la API del BFF
packages/config     tsconfig y ESLint compartidos
supabase/           migraciones del modelo de datos y consultas de coherencia (checks/)
```

## Añadir una página real

Crea la ruta específica (p. ej. `apps/web/src/app/[locale]/partidos/calendario/page.tsx`): Next la prioriza sobre el catch-all. Si la sección es nueva, añádela antes a `sitemap.ts` y a los mensajes (`nav.*`); un test comprueba que `es` y `en` tienen las mismas claves.
