# Diseño: fundaciones del front-end de Platzi FC (Sprint 0 + Sprint 1, parte front)

**Intención:** dejar la base sobre la que se construirán las páginas del MVP (Release 1), siguiendo `plan-cc.md` (secciones 1.1, 3 y 4) y las rutas de `platzi-fc-arquitectura-web.md` (secciones 1, 2 y Fase 3).

## Objetivos
- Monorepo **Turborepo + pnpm** con `apps/web`, `packages/ui`, `packages/types` y `packages/config`.
- `apps/web`: **Next.js (App Router) + TypeScript + Tailwind CSS**, React Server Components por defecto.
- `packages/ui`: design tokens y componentes base, documentados en **Storybook** con el addon de accesibilidad.
- **Layout global** según la home (bloques 0, 1 y 15): barra superior (idioma, login/Mi cuenta, Tienda, CTA Entradas), header con mega-menú (Equipos, Partidos, Noticias, Multimedia, Entradas, Club) y footer (sitemap resumido, redes, legal).
- **i18n** con rutas `/es` y `/en` (`/` redirige a `/es`), textos en ficheros de mensajes por idioma.
- **Rutas del sitemap** como páginas vacías con título y migas de pan, para tener la navegación completa.
- Calidad mínima de la DoD: lint, tests unitarios (Vitest), un e2e de humo con axe-core (Playwright) y un workflow de GitHub Actions con lint, tests y build.

## No objetivos
- Datos reales o de ejemplo, el cliente del BFF, Sanity y Algolia.
- Login real (el botón solo enlaza a `/es/socios-aficionados/mi-cuenta`).
- Terraform, despliegue en Vercel, Cloudflare y observabilidad.
- Diseño de alta fidelidad: los tokens son provisionales hasta que UX los defina.

## Restricciones
- Node 22 instalado. El pnpm de corepack falla por firmas antiguas: hay que actualizar corepack globalmente (`npm i -g corepack@latest`) antes de empezar.
- Versiones fijadas y lockfile incluido.
- Accesibilidad WCAG 2.2 AA: el mega-menú se puede usar con teclado y lector de pantalla.

## Enfoques
- **Seguir el stack del plan (elegido).** Ya está decidido en `plan-cc.md` 1.1; cambiarlo reabriría decisiones cerradas.
- Solo `apps/web`, sin monorepo: más rápido hoy, pero contradice la estructura del plan y obliga a reorganizar cuando lleguen el BFF y el servicio live.

## Decisiones propias (el plan no las fija)
- **i18n con `next-intl`**: segmento `[locale]`, middleware de redirección y helpers de navegación tipados. En este sprint los slugs de las URLs son en español en ambos idiomas (`/en/equipos`). Traducirlos se deja para el sprint de SEO (7), cuando se hagan hreflang y sitemap.xml.
- **Tailwind v4** con los tokens como variables CSS en `packages/ui` (un `theme.css` que importa `apps/web`).
- **Storybook dentro de `packages/ui`**, no como app aparte.
- **Componentes base:** Button, Link, Container, Heading, VisuallyHidden, SkipLink, LanguageSwitcher, TopBar, Header/MegaMenu, MobileNav, Footer, Breadcrumbs y PagePlaceholder.
- **Navegación definida en datos** (`apps/web/src/config/navigation.ts`), con claves de traducción. Header, footer y páginas vacías salen de la misma fuente.
- **Tienda** enlaza a `https://tienda.platzifc.com` (externo), como indica el sitemap.
- **Rutas dinámicas** (`[slug-jugador]`, `[temporada]/[slug-partido]`, etc.) creadas con una página vacía genérica, sin `generateStaticParams`.
- **Colores provisionales:** azul marino profundo y un verde de acento, con contraste AA verificado.

## Qué decide quien lo construya
Estructura interna de carpetas de cada paquete, la configuración de ESLint/Prettier y el detalle visual de los componentes, dentro de los tokens.
