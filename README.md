# Platzi FC: web

Monorepo del front-end de Platzi FC. Diseño y plan en [`plan-cc.md`](./plan-cc.md), [`platzi-fc-arquitectura-web.md`](./platzi-fc-arquitectura-web.md) y [`docs/superpowers/`](./docs/superpowers/).

## Requisitos

- Node 22 (ver `.nvmrc`; recomendado ≥ 22.13).
- pnpm vía corepack: `npm i -g corepack@latest && corepack enable`.

## Puesta en marcha

```bash
pnpm install
pnpm dev                      # http://localhost:3000 → /es
pnpm --filter @platzifc/ui storybook   # http://localhost:6006
```

## Scripts (raíz, vía Turborepo)

| Script | Qué hace |
|---|---|
| `pnpm dev` | Next.js en modo desarrollo |
| `pnpm build` | Build de producción |
| `pnpm lint` | ESLint (incluye jsx-a11y) |
| `pnpm typecheck` | TypeScript estricto |
| `pnpm test` | Tests unitarios (Vitest) |
| `pnpm test:e2e` | E2E + accesibilidad con axe (Playwright, escritorio y móvil) |

## Estructura

```
apps/web            Next.js (App Router) + next-intl + Tailwind
  src/config/sitemap.ts      árbol del sitemap: única fuente de header, footer, migas y rutas
  src/app/[locale]/[...path] página vacía para cualquier ruta del sitemap sin página propia
  messages/{es,en}.json      textos por idioma
packages/ui         design tokens (theme.css) y componentes, con Storybook
packages/types      tipos compartidos (Locale, NavLink, NavSection)
packages/config     tsconfig y ESLint compartidos
supabase/           migraciones del modelo de datos
```

## Añadir una página real

Crea la ruta específica (p. ej. `apps/web/src/app/[locale]/partidos/calendario/page.tsx`): Next la prioriza sobre el catch-all. Si la sección es nueva, añádela antes a `sitemap.ts` y a los mensajes (`nav.*`); un test comprueba que `es` y `en` tienen las mismas claves.
