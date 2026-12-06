# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project context

Website for Platzi FC, a football club. The source of truth for scope and sequencing lives in three places:

- `plan-cc.md`: stack, releases (MVP → R2 → R3), sprints and the Supabase data model (Annex A).
- `platzi-fc-arquitectura-web.md`: sitemap, home blocks and URL conventions.
- `docs/superpowers/specs/` and `docs/superpowers/plans/`: design docs and implementation plans per piece of work.

The docs, UI copy and commit messages are written in Spanish. Code identifiers are in English.

What exists today:

- **Front-end foundation (Sprint 0 + 1):** monorepo, layout and i18n. Sitemap routes without their own page fall back to an empty placeholder.
- **BFF and sports ingestion (Sprint 2):** `apps/bff` (NestJS) ingests a simulated Sportmonks-shaped provider into `sports.*` and exposes a read API `/v1`.
- **First data pages:** home (match strip + short standings), squad, player, fixtures, results, standings and a basic Match Center. They read only from the BFF: the front never talks to Supabase directly (plan, decision 3).

Design doc for the BFF work: `docs/superpowers/specs/2026-12-05-bff-ingesta-deportiva-design.md`.

## Commands

Run these from the repo root (Turborepo + pnpm 12 via corepack, Node 22):

```bash
pnpm install
pnpm dev                                   # Next.js on :3000 (/ → /es)
pnpm lint | pnpm typecheck | pnpm test | pnpm build
pnpm --filter @platzifc/web test:e2e       # Playwright: builds, then serves on :3100 (desktop + Pixel 7 projects)
pnpm --filter @platzifc/ui storybook       # :6006
pnpm --filter @platzifc/ui build-storybook

# BFF (needs apps/bff/.env, see .env.example)
pnpm --filter @platzifc/bff dev                  # NestJS on :4000, OpenAPI at /docs
pnpm --filter @platzifc/bff ingest:fixtures      # sends the simulated season through the signed webhook (BFF must be running)
pnpm --filter @platzifc/bff ingest:reset -- --yes   # empties sports.* and the 'sports' rows of ops.webhook_inbox
pnpm --filter @platzifc/bff fixtures:generate    # regenerates fixtures/season-2026-27.json and the crests (deterministic)
pnpm --filter @platzifc/bff db:pull              # re-introspect Prisma (uses DIRECT_URL, port 5432)
```

To run a single test:

```bash
pnpm --filter @platzifc/web exec vitest run src/lib/routes.test.ts -t "humanizeSlug"
pnpm --filter @platzifc/ui exec vitest run src/components/MegaMenu
pnpm --filter @platzifc/web exec playwright test -g "selector de idioma" --project=desktop
```

Gotchas:

- **Stale e2e server.** Playwright uses `reuseExistingServer` outside CI. A leftover `next-server` process on :3100 will make the tests run against an old build. Stop it with `pkill -f next-server`.
- **Turbo cache.** Turbo can replay cached test results. Use `pnpm test --force` to make sure the tests actually run.
- **E2E use a fake BFF.** `apps/web/e2e/mock-bff/server.mjs` serves JSON from `e2e/mock-bff/data/` on :3200; Playwright starts it before the web build. Refresh the JSON from a real BFF with `node e2e/mock-bff/capture.mjs`. A leftover mock on :3200 is also reused outside CI.

## Architecture

### Packages

| Package | Role |
|---|---|
| `apps/web` (`@platzifc/web`) | Next.js 16 App Router + next-intl 4 + Tailwind 4 |
| `packages/ui` (`@platzifc/ui`) | Presentational components and design tokens. Imported per component, e.g. `@platzifc/ui/MegaMenu`; the export map is `./*` → `src/components/*/index.ts` |
| `apps/bff` (`@platzifc/bff`) | NestJS 12 + Prisma 7 (adapter-pg). CommonJS, built with `tsc` (not esbuild/tsx: Nest needs decorator metadata). Ingestion + read API `/v1` |
| `packages/types` | Shared types: `locales`/`Locale`, `NavLink`, `NavSection`, and the BFF contracts (`sports.ts`). The BFF may only `import type` from it |
| `packages/config` | Shared tsconfig presets and ESLint flat configs (base, react) |

### The sitemap tree drives navigation and routing

`apps/web/src/config/sitemap.ts` is the single data tree for the whole sitemap. It feeds:

- the header mega-menu (`headerSections`), the mobile menu and the footer, through `lib/navigation.ts`;
- breadcrumbs and page titles;
- the catch-all route `app/[locale]/[...path]/page.tsx`.

How a URL resolves (`lib/routes.ts` `resolveRoute`):

1. At each level, an exact static child wins over a dynamic one.
2. Dynamic nodes match any segment, unless they define a `pattern`. Example: the season only matches `YYYY-YY`, so unknown paths under `/partidos` return 404.
3. If nothing matches, or the final node is external (e.g. `tienda`), the page calls `notFound()`.
4. Params are URL-decoded (`decodeSegments`) before resolving.

Every `labelKey` is a flat key under the `nav` namespace in `apps/web/messages/{es,en}.json`. A test fails if the two files have different keys, or if any `labelKey` is missing from either.

**Adding a real page:** create the specific route, e.g. `app/[locale]/partidos/calendario/page.tsx`. Next gives it priority over the catch-all. If it is a new section, add it to `sitemap.ts` and to the messages first.

### i18n

- **Locales:** `es` (default) and `en`, defined in `src/i18n/routing.ts`.
- **Prefix:** `localePrefix: 'always'`.
- **No detection:** `localeDetection: false` because the spec says `/` always goes to `/es`.
- **Proxy:** Next 16 renamed middleware to `proxy.ts`. It runs the next-intl middleware.
- **Unsupported locale:** `/fr/x` redirects to `/es/fr/x`, which returns 404.
- **Layouts:** the root `app/layout.tsx` only passes children through. `<html lang>` is rendered by `app/[locale]/layout.tsx`.

### Server/client boundary for links

`packages/ui` components never import next-intl. They receive text that is already translated, plus a `linkComponent` prop (the default is `<a>`).

- **Server components** (TopBar, Footer, Breadcrumbs) receive the next-intl `Link` from `@/i18n/navigation`.
- **Client components** (MegaMenu, MobileNav) must receive `ClientLink` from `src/components/ClientLink.tsx`. It is a `'use client'` re-export. Passing the server `Link` function to them fails at build time.
- **External links** are rendered by the internal `SmartLink` as a plain `<a>`.
- **Where translation happens:** `SiteChrome.tsx` is the server component that translates everything and assembles the layout.

### Styling

- **Tokens:** Tailwind v4 is configured in CSS. The tokens live in `packages/ui/src/theme.css` (`@theme`), and the app imports them in `apps/web/src/app/globals.css`.
- **`@source` path:** that same file uses `@source '../../../../packages/ui/src'` so Tailwind scans the ui classes. Keep this path in sync if the folders move.
- **Brand colours (provisional):** `brand-navy` and `brand-green`. Green is only ever a background behind navy text, for AA contrast.

### Accessibility is enforced in tests

- **Target:** WCAG 2.2 AA.
- **E2E:** runs axe with tags `wcag2a/2aa/21a/21aa/22aa` and checks that a 320 px viewport has no horizontal scroll (reflow).
- **Menu patterns:** the menus follow the disclosure pattern (button + `aria-expanded` + panel), not `role="menu"`. Escape, an outside mousedown, or focus leaving the menu closes it.
- **Lint:** `jsx-a11y` is on.

### BFF and data flow

- **Ingestion** (plan A.5.1): `POST /webhooks/sports` checks the HMAC (`x-platzifc-signature`), stores the event in `ops.webhook_inbox` (unique `source, external_id`), maps it with `sportmonks.mapper.ts` and applies it with a `SportsWriter`. A `processed` event is skipped; a `failed` one is retried on resend, up to 5 attempts. A `match.finished` replaces the match's events, line-ups and stats and calls `sports.recalculate_standings`.
- **Provider adapter:** `SportsProvider` interface; today `FixtureSportsProvider` reads `apps/bff/fixtures/season-2026-27.json` (fictional Liga Nacional 2026/27, matches before 2026-12-05 are finished). Real Sportmonks = another adapter.
- **Tests without a DB:** ingestion runs against in-memory writer/inbox. `prisma-sports-writer.int.test.ts` only runs with `DATABASE_URL` exported.
- **Front data layer:** `apps/web/src/lib/bff.ts` (`bffGet` → `ok` | `not_found` | `unavailable`), cached by tags (`standings`, `matches`, `squad`, `players`, `home`). The BFF calls `POST /api/revalidate` (shared `REVALIDATE_SECRET`). An unreachable BFF renders `DataUnavailable`, never a 500.
- **Coherence checks:** `supabase/checks/sports_coherence.sql` — each query returns rows only on a violation.

## Known quirks

- **Next 16 renders `notFound()` from the catch-all oddly.** The response is a 404, but its HTML is an error shell (`<html id="__next_error__">`), and the localized 404 page is drawn on the client. This is accepted behaviour, so don't "fix" it.
- **Next 16 regenerates `apps/web/AGENTS.md` on `next dev`.** That file is gitignored. It says the installed Next has breaking changes compared to training data. Check `node_modules/next/dist/docs/` before using unfamiliar Next APIs.
- **Version pins:**
  - TypeScript 6.0.3 and ESLint 9: typescript-eslint and the eslint-plugin peer ranges don't support TS 7 or ESLint 10 yet.
  - jsdom 28: newer versions need Node ≥ 22.13 or ≥ 22.22.
  - All versions are pinned exactly.
- **Dependency build scripts:** pnpm 12 fails in CI unless each dependency's build scripts are decided explicitly. `pnpm-workspace.yaml` → `allowBuilds` denies esbuild, @swc/core and @parcel/watcher, which ship prebuilt binaries. When a new dependency triggers `ERR_PNPM_IGNORED_BUILDS`, run `pnpm approve-builds '!pkg'` (deny) or `'pkg'` (approve).
- **TS 6 deprecations:** `baseUrl` is deprecated in TS 6. Use `paths` only.

## Supabase

The data model from Annex A of `plan-cc.md` is already applied to remote project `uwydcurwcekjirkattyl` (see `.mcp.json`).

- **Schemas:** `sports`, `fans`, `commerce`, `media` and `ops`.
- **Security and data:** RLS is on for every table, and the schemas are not exposed in the Data API. `sports.*` holds the fictional season loaded by `ingest:fixtures`; the other schemas are empty.
- **Connection strings:** `DATABASE_URL` is Supavisor in transaction mode (6543) for the BFF runtime. `DIRECT_URL` is session mode (5432), only for `prisma db pull`: introspection hangs on 6543.
- **Region:** the project is in `us-west-2`, but plan A.1 requires an EU region (GDPR). Fine for fictional data; migrate before storing personal data (R2).
- **Never `truncate … cascade` in `sports`:** FKs reach `fans.*` (e.g. `profiles.favorite_player_id`). `ingest:reset` deletes table by table instead.
- **Prisma upsert on `seasons`:** Prisma picks the partial index `seasons_one_current` as conflict target (42P10), so the writer uses find + update/create.
- **Migrations:** the SQL files are in `supabase/migrations/`. They were applied through the Supabase MCP server, not the CLI, and each filename matches the version recorded on the remote.
- **Design doc:** `docs/superpowers/specs/2026-12-05-modelo-supabase-design.md`.

## CI

`.github/workflows/ci.yml` runs on pushes and PRs to `main`. The steps are: frozen install, lint, typecheck, unit tests, build, then Playwright with Chromium, uploading the report if it fails.

The remote is `https://github.com/datorot93/platzi-fc`. Pushing a workflow file needs a token with the `workflow` scope.
