# Fundaciones del front-end de Platzi FC: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** monorepo con `apps/web` (Next.js + next-intl + Tailwind), `packages/ui` (tokens, componentes base y Storybook), layout global y todas las rutas del sitemap como páginas vacías en `/es` y `/en`.

**Architecture:** pnpm workspaces + Turborepo. `packages/ui` solo tiene componentes de presentación: reciben textos ya traducidos y un `linkComponent`. `apps/web` traduce, define el árbol del sitemap en un único fichero de datos y lo resuelve con una ruta catch-all `[locale]/[...path]`. Las páginas reales de sprints futuros serán rutas específicas, que en Next tienen prioridad sobre el catch-all.

**Tech Stack:** Node 22, pnpm 10+ (vía corepack actualizado), Turborepo 2, Next.js 16 (App Router, `proxy.ts`), React 19, next-intl 4, Tailwind CSS 4, Storybook (react-vite), Vitest + Testing Library, Playwright + @axe-core/playwright, ESLint (flat config) + Prettier, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-05-frontend-fundaciones-design.md`

## Global Constraints

- Versiones exactas en `package.json` (sin `^` ni `~`) y `pnpm-lock.yaml` incluido en el commit.
- TypeScript estricto (`"strict": true`, `"noUncheckedIndexedAccess": true`). Usar la última versión que funcione con Next y Storybook; si TS 7 da problemas con algún tooling, fijar la última 6.x.
- Idiomas: `es` (por defecto) y `en`. `/` redirige a `/es`. Los slugs de las URLs son en español en ambos idiomas.
- Convención de URLs: `/{lang}/{seccion}/{subseccion}/{slug}` en minúsculas y kebab-case.
- La Tienda es un enlace externo a `https://tienda.platzifc.com`.
- WCAG 2.2 AA: 0 violaciones de axe en el e2e; el mega-menú se puede usar con teclado.
- Componentes de servidor por defecto; `"use client"` solo en MegaMenu, MobileNav y LanguageSwitcher.
- Colores provisionales: `--color-brand-navy: #0b1f3a`, `--color-brand-green: #00c46a`, `--color-ink: #0f172a`, `--color-surface: #ffffff`, `--color-muted: #475569`. El verde solo como fondo con texto navy (no como texto sobre blanco).
- Sin datos, sin BFF y sin login real.

## Review Focus

1. **Idioma desconocido o ausente:** `/fr/equipos` da 404; `/equipos` redirige a `/es/equipos`; `/` redirige a `/es`. (Task 3 y Task 6)
2. **Cambio de idioma en una página profunda:** en `/es/partidos/calendario`, el selector lleva a `/en/partidos/calendario`, no a la home. (Task 5)
3. **Rutas inexistentes frente a dinámicas:** `/es/equipos/primer-equipo/plantilla/cualquier-jugador` muestra la página vacía; `/es/equipos/no-existe` da 404. (Task 4)
4. **Mega-menú con teclado:** Escape cierra y devuelve el foco al botón; abrir una sección cierra la otra; sacar el foco del menú lo cierra. (Task 5)
5. **Traducciones incompletas:** `es.json` y `en.json` tienen las mismas claves, y toda `labelKey` del árbol existe en ambos. (Task 4)

---

### Task 1: Monorepo y tooling

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.nvmrc` (`22`), `.prettierrc`, `.editorconfig`
- Create: `packages/config/package.json` (`@platzifc/config`), `packages/config/tsconfig/base.json`, `packages/config/tsconfig/nextjs.json`, `packages/config/tsconfig/react-library.json`, `packages/config/eslint/base.js`, `packages/config/eslint/react.js`
- Create: `packages/types/package.json` (`@platzifc/types`), `packages/types/src/index.ts`, `packages/types/tsconfig.json`

**Interfaces:**
- Produces: los scripts raíz `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (que llaman a `turbo run <task>`), y los tipos en `@platzifc/types`:
  ```ts
  export const locales = ['es', 'en'] as const;
  export type Locale = (typeof locales)[number];
  export interface NavLink { label: string; href: string; external?: boolean }
  export interface NavSection { label: string; href: string; links: NavLink[] }
  ```

- [ ] **Step 1:** Arreglar pnpm: `npm i -g corepack@latest && corepack enable && corepack prepare pnpm@latest --activate`. Comprobar: `pnpm -v` imprime una versión sin error. Fijar `"packageManager": "pnpm@<versión>"` en el `package.json` raíz.
- [ ] **Step 2:** Crear el workspace (`apps/*`, `packages/*`), `turbo.json` con las tareas `build` (outputs `.next/**`, `!.next/cache/**`, `storybook-static/**`), `lint`, `typecheck`, `test`, `test:e2e` y `dev` (persistent, sin caché), y los paquetes `config` y `types`. `.gitignore`: `node_modules`, `.next`, `.turbo`, `storybook-static`, `playwright-report`, `test-results`, `.env*` (excepto `.env.example`), `.claude/settings.local.json`.
- [ ] **Step 3:** Verificar: `pnpm install && pnpm typecheck && pnpm lint` termina con código 0.
- [ ] **Step 4:** Dos commits, en este orden:
  1. `docs: arquitectura, plan y modelo de datos`, con los ficheros que ya existían: `*.md`, `docs/`, `supabase/`, `.mcp.json`, `skills-lock.json`, `.agents/` y `.claude/skills/`. Nunca `.claude/settings.local.json`.
  2. `chore: monorepo Turborepo + pnpm con paquetes config y types`, con el resto.

---

### Task 2: `packages/ui`: tokens, componentes base y Storybook

**Files:**
- Create: `packages/ui/package.json` (`@platzifc/ui`, exports `./theme.css` y `./*` → `src/components/*/index.ts`), `packages/ui/tsconfig.json`, `packages/ui/vitest.config.ts`, `packages/ui/vitest.setup.ts`
- Create: `packages/ui/src/theme.css` (`@theme` de Tailwind v4 con los colores de Global Constraints, la escala tipográfica y `--font-sans`)
- Create: `packages/ui/src/components/{Button,Container,Heading,VisuallyHidden,SkipLink}/{X.tsx,X.test.tsx,X.stories.tsx,index.ts}`
- Create: `packages/ui/.storybook/main.ts`, `packages/ui/.storybook/preview.ts` (importa `theme.css` con Tailwind vía `@tailwindcss/vite`; addon `@storybook/addon-a11y`)

**Interfaces:**
- Consumes: `@platzifc/config` (tsconfig `react-library.json`, eslint `react.js`).
- Produces:
  ```ts
  Button(props: { variant?: 'primary' | 'secondary' | 'ghost'; size?: 'sm' | 'md'; asChild?: false } & ButtonHTMLAttributes<HTMLButtonElement>)
  Container(props: { as?: ElementType; className?: string; children: ReactNode })   // max-w-7xl mx-auto px-4
  Heading(props: { level: 1|2|3|4; className?: string; children: ReactNode })       // renderiza <h{level}>
  VisuallyHidden(props: { children: ReactNode })                                     // clase sr-only
  SkipLink(props: { href?: string; children: ReactNode })                            // href por defecto '#contenido'
  ```

- [ ] **Step 1:** Escribir los tests:
  - `Button`: con `variant="primary"` renderiza un `<button>` con `type="button"` por defecto; con `disabled` tiene el atributo `disabled`.
  - `Heading`: `level={3}` renderiza `getByRole('heading', { level: 3 })`.
  - `SkipLink`: es un enlace con `href="#contenido"`; tiene la clase `sr-only` y `focus:not-sr-only`.
  - `VisuallyHidden`: el texto está en el documento con la clase `sr-only`.
- [ ] **Step 2:** `pnpm --filter @platzifc/ui test`. Resultado esperado: FAIL (módulos no encontrados).
- [ ] **Step 3:** Implementar los cinco componentes y `theme.css`.
- [ ] **Step 4:** `pnpm --filter @platzifc/ui test`. Resultado esperado: PASS.
- [ ] **Step 5:** `pnpm --filter @platzifc/ui build-storybook` termina sin errores y el panel a11y no muestra violaciones en las historias (comprobado con `storybook dev` o con `test-runner`, si se añade).
- [ ] **Step 6:** Commit: `feat(ui): design tokens, componentes base y Storybook`.

---

### Task 3: `apps/web`: Next.js, Tailwind y next-intl

**Files:**
- Create: `apps/web/package.json` (`@platzifc/web`), `next.config.ts` (plugin de next-intl, `transpilePackages: ['@platzifc/ui']`), `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`
- Create: `apps/web/src/i18n/routing.ts`, `apps/web/src/i18n/navigation.ts`, `apps/web/src/i18n/request.ts`, `apps/web/src/proxy.ts`
- Create: `apps/web/messages/es.json`, `apps/web/messages/en.json`
- Create: `apps/web/src/app/globals.css` (`@import "tailwindcss"; @import "@platzifc/ui/theme.css"; @source "../../../../packages/ui/src";`)
- Create: `apps/web/src/app/[locale]/layout.tsx`, `apps/web/src/app/[locale]/page.tsx`, `apps/web/src/app/[locale]/not-found.tsx`
- Test: `apps/web/src/i18n/routing.test.ts`

**Interfaces:**
- Consumes: `locales` y `Locale` de `@platzifc/types`.
- Produces:
  - `routing = defineRouting({ locales, defaultLocale: 'es', localePrefix: 'always' })`.
  - `Link`, `redirect`, `usePathname`, `useRouter` y `getPathname` de `createNavigation(routing)` en `@/i18n/navigation`.
  - El layout `[locale]` llama a `hasLocale(routing.locales, locale)` y, si falla, a `notFound()`; llama a `setRequestLocale`; pone `<html lang={locale}>` y un `<main id="contenido">`.
  - `generateStaticParams` devuelve los dos idiomas.
  - `proxy.ts` usa `createMiddleware(routing)` con un matcher que excluye `api`, `_next`, `_vercel` y ficheros con punto. En Next 16 el fichero se llama `proxy.ts`; si la versión instalada de next-intl documenta otro nombre, seguir su documentación.

- [ ] **Step 1:** Test en `routing.test.ts`: `routing.locales` es igual a `['es','en']` y `routing.defaultLocale` es `'es'`.
- [ ] **Step 2:** Ejecutarlo y ver que falla. Después, implementar lo anterior. En la home provisional, poner un `<Heading level={1}>` con `t('home.title')` ("Platzi FC" en ambos idiomas).
- [ ] **Step 3:** `pnpm --filter @platzifc/web test` pasa (PASS). `pnpm --filter @platzifc/web build` termina sin errores.
- [ ] **Step 4:** Con `pnpm --filter @platzifc/web start`:
  - `curl -sI localhost:3000/` responde con un 307 cuya `location` es `/es`.
  - `curl -sI localhost:3000/fr` responde 404.
- [ ] **Step 5:** Commit: `feat(web): Next.js con next-intl (/es, /en) y Tailwind`.

---

### Task 4: Árbol del sitemap, resolución de rutas, migas de pan y páginas vacías

**Files:**
- Create: `apps/web/src/config/sitemap.ts` (el árbol de datos)
- Create: `apps/web/src/lib/routes.ts`
- Test: `apps/web/src/lib/routes.test.ts`, `apps/web/src/config/messages.test.ts`
- Create: `packages/ui/src/components/Breadcrumbs/*`, `packages/ui/src/components/PagePlaceholder/*` (con test y story)
- Create: `apps/web/src/app/[locale]/[...path]/page.tsx`
- Modify: `apps/web/messages/es.json` y `apps/web/messages/en.json` (namespace `nav`)

**Interfaces:**
- Consumes: `NavLink` de `@platzifc/types`, `routing` de la Task 3.
- Produces:
  ```ts
  // sitemap.ts
  export interface RouteNode {
    segment: string;          // 'equipos', o el nombre del parámetro si dynamic (p. ej. 'slug-jugador')
    labelKey: string;         // clave en el namespace 'nav', p. ej. 'equipos.plantilla'
    dynamic?: boolean;        // coincide con cualquier segmento
    external?: string;        // URL absoluta; no se resuelve como página
    children?: RouteNode[];
  }
  export const sitemap: RouteNode[];
  export const headerSections: string[] = ['equipos','partidos','noticias','multimedia','entradas','club'];

  // routes.ts
  export interface ResolvedCrumb { labelKey: string | null; label: string | null; href: string } // label se usa en segmentos dinámicos
  export function resolveRoute(segments: string[]): { node: RouteNode; crumbs: ResolvedCrumb[] } | null;
  export function humanizeSlug(slug: string): string; // 'luka-perez' → 'Luka Perez'
  export function allLabelKeys(nodes?: RouteNode[]): string[];
  ```
  Componentes de UI:
  ```ts
  Breadcrumbs(props: { items: NavLink[]; label: string; linkComponent?: ElementType })
  // <nav aria-label={label}><ol>; el último elemento sin enlace y con aria-current="page"
  PagePlaceholder(props: { title: string; description: string; breadcrumbs?: ReactNode })
  ```

**Contenido del árbol** (fijado por el sitemap; los segmentos son literales):
- `equipos`: tiene los hijos `primer-equipo`, `femenino`, `filial` y `academia`.
  - **Subárbol de equipo**, compartido por `primer-equipo` y `femenino`:
    - `plantilla` > `[slug-jugador]`
    - `cuerpo-tecnico` > `[slug-staff]`
    - `estadisticas`
    - `lesionados-sancionados`
  - `filial` es una hoja.
  - `academia` tiene estos hijos:
    - `categorias` > `[sub-xx]`
    - `metodologia`
    - `pruebas-captacion`
    - `escuelas-campus`
- `partidos` tiene estos hijos:
  - `calendario`
  - `resultados`
  - `clasificacion` > `[competicion]`
  - `[temporada]` > `[slug-partido]` > `previa`, `en-vivo`, `cronica`, `estadisticas`, `alineaciones`, `galeria` y `video`
- `noticias` tiene una categoría por hijo (`primer-equipo`, `femenino`, `academia`, `club`, `fundacion`), y cada una tiene `[slug-noticia]` como hijo.
- `multimedia` tiene estos hijos:
  - `videos` > `[slug]`
  - `galerias` > `[slug]`
  - `platzi-fc-tv`
- `entradas` tiene los hijos `partidos`, `abonos`, `hospitality-vip`, `mapa-estadio` y `faq-acceso`.
- `socios-aficionados` tiene estos hijos:
  - `hazte-socio`
  - `beneficios`
  - `penas`
  - `mi-cuenta` > `perfil`, `mis-entradas`, `mis-pedidos`, `mi-abono` y `preferencias`
- `tienda` es externa (`https://tienda.platzifc.com`).
- `club` tiene estos hijos:
  - `historia`
  - `palmares`
  - `leyendas` > `[slug]`
  - `estadio` > `tour-museo`
  - `directiva-organigrama`
  - `transparencia`
  - `fundacion`
- `patrocinadores`, `sala-de-prensa` y `empleo` son hojas.
- `legal` tiene los hijos `privacidad`, `cookies`, `terminos` y `accesibilidad`.

**Algoritmo de `resolveRoute`:** recorrer los segmentos por niveles. En cada nivel, primero se busca un hijo estático cuyo `segment` coincida exactamente; si no lo hay, el primer hijo `dynamic`. Si no hay coincidencia, o el nodo final es `external`, se devuelve `null`. Las migas empiezan en la home (`labelKey: 'home'`, `href: '/'`).

- [ ] **Step 1:** Tests en `routes.test.ts`:
  - `resolveRoute(['partidos','calendario'])` resuelve al nodo `calendario`; las migas tienen `href` `/`, `/partidos` y `/partidos/calendario`.
  - `resolveRoute(['partidos','2027-28','pfc-vs-rival-2027-09-12','en-vivo'])` da 5 migas; las dinámicas usan `label` `'2027-28'` y `'Pfc Vs Rival 2027 09 12'`, con `labelKey` `null`.
  - `resolveRoute(['equipos','femenino','plantilla','ana-ruiz'])` resuelve (el subárbol se reutiliza).
  - `resolveRoute(['equipos','no-existe'])` devuelve `null`.
  - `resolveRoute(['tienda'])` devuelve `null`.
  - `resolveRoute([])` devuelve `null`.
  - `humanizeSlug('luka-perez')` devuelve `'Luka Perez'`.
- [ ] **Step 2:** Test en `messages.test.ts`: las claves aplanadas de `es.json` y `en.json` son iguales; cada clave de `allLabelKeys()` existe como `nav.<clave>` en los dos ficheros.
- [ ] **Step 3:** Tests de UI: `Breadcrumbs` con 3 items renderiza 2 enlaces y un último elemento con `aria-current="page"`; `PagePlaceholder` renderiza un `h1` con el `title`.
- [ ] **Step 4:** Ejecutar los tests y ver que fallan. Implementar `sitemap.ts`, `routes.ts`, los mensajes (`nav.*`, más `placeholder.description`, que dice "Esta sección está en construcción." en español y "This section is under construction." en inglés, y `breadcrumbs.label`, que es "Migas de pan" / "Breadcrumb") y los dos componentes.
- [ ] **Step 5:** `[...path]/page.tsx`: llama a `resolveRoute(params.path)`. Si da `null`, llama a `notFound()`. Si resuelve, renderiza `PagePlaceholder` con el título del último crumb y `Breadcrumbs` con el `Link` de next-intl como `linkComponent`. `generateMetadata` pone el `title` con el formato `"<título> | Platzi FC"`.
- [ ] **Step 6:** `pnpm test` pasa (PASS). `pnpm --filter @platzifc/web build` termina sin errores.
- [ ] **Step 7:** Commit: `feat(web): árbol del sitemap, rutas vacías y migas de pan`.

---

### Task 5: Layout global (barra superior, header con mega-menú, menú móvil y footer)

**Files:**
- Create in `packages/ui/src/components/` (cada uno con test y story): `TopBar`, `LanguageSwitcher`, `MegaMenu`, `MobileNav`, `Footer`, `SiteHeader`
- Create: `apps/web/src/components/SiteChrome.tsx`, un componente de servidor que traduce el sitemap a `NavSection[]` y monta las piezas
- Create: `apps/web/src/components/LocaleSwitcher.tsx` (`"use client"`; usa `usePathname` de next-intl y pasa los `href` a `LanguageSwitcher`)
- Modify: `apps/web/src/app/[locale]/layout.tsx` (SkipLink + SiteChrome + main + Footer)
- Modify: los ficheros de mensajes (namespace `chrome`)

**Interfaces:**
- Consumes: `NavSection`, `NavLink` y `Locale`; `sitemap` y `headerSections` de la Task 4.
- Produces:
  ```ts
  TopBar(props: { languageSwitcher: ReactNode; accountLink: NavLink; shopLink: NavLink; ticketsLink: NavLink; linkComponent?: ElementType })
  LanguageSwitcher(props: { current: Locale; options: { locale: Locale; label: string; href: string }[]; label: string })
  // enlaces con hrefLang y lang; el actual con aria-current="true"
  MegaMenu(props: { sections: NavSection[]; label: string; linkComponent?: ElementType })      // "use client"
  MobileNav(props: { sections: NavSection[]; openLabel: string; closeLabel: string; linkComponent?: ElementType }) // "use client"
  SiteHeader(props: { logo: ReactNode; nav: ReactNode; mobileNav: ReactNode })
  Footer(props: { sections: NavSection[]; legal: NavLink[]; social: NavLink[]; copyright: string; linkComponent?: ElementType })
  ```
- **Contenido:**
  - Barra superior: el enlace de cuenta va a `/socios-aficionados/mi-cuenta`, el de tienda al enlace externo y el CTA de entradas a `/entradas` (como `Button` primario).
  - Mega-menú: las seis secciones de `headerSections`, con sus hijos directos.
  - Footer: todas las secciones de primer nivel excepto `legal`. Los enlaces de `legal` van al pie, y las redes son placeholders `#` con `aria-label`.

**Comportamiento del MegaMenu** (patrón disclosure, no `role="menu"`):
- Cada sección es un `<button aria-expanded aria-controls>` seguido de un panel.
- Click, Enter o Space alternan el panel; abrir uno cierra el que estuviera abierto.
- Escape cierra el panel y devuelve el foco a su botón.
- Si el foco sale del `<nav>` o hay un click fuera, se cierra.

- [ ] **Step 1:** Tests:
  - `MegaMenu`: al hacer click en "Equipos", `aria-expanded` pasa a `"true"` y el enlace "Plantilla" se ve.
  - `MegaMenu`: con "Equipos" abierto, al hacer click en "Partidos" se cierra Equipos.
  - `MegaMenu`: con "Equipos" abierto, Escape lo cierra y el foco vuelve al botón "Equipos".
  - `MegaMenu`: un `mousedown` en `document.body` lo cierra.
  - `MobileNav`: el botón con `openLabel` tiene `aria-expanded="false"` y, tras el click, `"true"`, y se ven las secciones.
  - `LanguageSwitcher`: con `current="es"` y `options` con hrefs `/es/partidos/calendario` y `/en/partidos/calendario`, el enlace "English" tiene `href="/en/partidos/calendario"`, `hrefLang="en"` y no tiene `aria-current`.
  - `Footer`: renderiza un `contentinfo` con los enlaces legales.
- [ ] **Step 2:** Ejecutar los tests y ver que fallan. Implementar.
- [ ] **Step 3:** En `LocaleSwitcher`, el `href` de cada idioma se construye con `getPathname({ href: pathname, locale })`, para conservar la ruta actual.
- [ ] **Step 4:** En el layout, el orden es `SkipLink` → `TopBar` → `SiteHeader` → `<main id="contenido">` → `Footer`. El `MegaMenu` se ve en `lg` y superiores, y el `MobileNav` por debajo.
- [ ] **Step 5:** `pnpm test` y `pnpm build` pasan. Comprobar a mano en `pnpm dev` que, en `/es/partidos/calendario`, el selector lleva a `/en/partidos/calendario`.
- [ ] **Step 6:** Commit: `feat: layout global con mega-menú accesible, menú móvil y footer`.

---

### Task 6: E2E de humo, accesibilidad y CI

**Files:**
- Create: `apps/web/playwright.config.ts` (`webServer`: `pnpm build && pnpm start` en el puerto 3000; proyectos chromium desktop y móvil, `Pixel 7`)
- Create: `apps/web/e2e/smoke.spec.ts`
- Create: `.github/workflows/ci.yml`
- Create: `README.md` (cómo instalar, los scripts y la estructura)

**Interfaces:**
- Consumes: todo lo anterior.

- [ ] **Step 1:** Tests en `smoke.spec.ts`:
  - `/` termina en `/es`, con un h1 "Platzi FC" y `html[lang="es"]`.
  - `/equipos` redirige a `/es/equipos`.
  - `/fr/equipos` responde 404.
  - `/es/equipos/no-existe` responde 404.
  - `/es/equipos/primer-equipo/plantilla/luka-perez` responde 200, con un h1 "Luka Perez" y las migas Inicio › Equipos › Primer equipo › Plantilla › Luka Perez.
  - En `/es/partidos/calendario`, el click en "English" lleva a `/en/partidos/calendario` con `html[lang="en"]`.
  - Escritorio: con el foco en "Equipos", Enter abre el panel, Tab llega a "Primer equipo" y Escape cierra el panel con el foco de vuelta en el botón.
  - Móvil: el botón de menú abre la navegación y se llega a "Calendario".
  - axe (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`) devuelve 0 violaciones en `/es`, `/en/partidos/calendario`, `/es/club/historia` y con el mega-menú abierto.
  - El SkipLink es el primer elemento enfocable y lleva a `#contenido`.
- [ ] **Step 2:** `pnpm exec playwright install chromium` y después `pnpm --filter @platzifc/web test:e2e`. Resultado esperado: todo PASS. Corregir lo que falle en el código, no en los tests.
- [ ] **Step 3:** Escribir `ci.yml`:
  - Se ejecuta en `push` y `pull_request` a `main`.
  - Usa Node 22 de `.nvmrc`, `pnpm/action-setup` y caché de pnpm.
  - Pasos: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, instalación de Playwright chromium y `pnpm --filter @platzifc/web test:e2e`.
  - Si falla, sube `playwright-report` como artefacto.
- [ ] **Step 4:** Verificación final en local: `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm --filter @platzifc/web test:e2e` termina con código 0.
- [ ] **Step 5:** Commit: `test: e2e de humo con axe y workflow de CI`.
