# Arquitectura web: Platzi FC

**Referencias analizadas (patrones comunes):**
- **Real Madrid:** separa Fútbol / Baloncesto / Club, tiene una sección RM Play de vídeo y una zona de socios muy marcada.
- **FC Barcelona:** organiza el sitio por equipos (masculino, femenino, Atlètic, cantera), con Culers como registro de aficionados y Barça One como OTT.
- **Arsenal:** pone primero el contenido (Video, News) y luego Tickets/Membership, con un fixture center muy limpio.
- **Man City:** CityPlus como zona de login con contenido exclusivo y un hub de partido (Matchday Live) muy desarrollado.

**Lo que aplico a Platzi FC:** navegación por equipo, un hub central de partido, un ID único de aficionado (SSO), y la tienda y la venta de entradas en subdominios o servicios desacoplados.

---

## 1. Mapa del sitio (sitemap jerárquico)

```
/ (Inicio)
├── /equipos
│   ├── /primer-equipo
│   │   ├── /plantilla                (listado + filtros)
│   │   │   └── /[slug-jugador]        (ficha)
│   │   ├── /cuerpo-tecnico
│   │   │   └── /[slug-staff]
│   │   ├── /estadisticas              (temporada, líderes, históricos)
│   │   └── /lesionados-sancionados
│   ├── /femenino                      (misma estructura que primer equipo)
│   ├── /filial
│   └── /academia
│       ├── /categorias/[sub-xx]
│       ├── /metodologia
│       ├── /pruebas-captacion         (formulario)
│       └── /escuelas-campus
├── /partidos
│   ├── /calendario                    (filtro por equipo/competición)
│   ├── /resultados
│   ├── /clasificacion/[competicion]
│   └── /[temporada]/[slug-partido]    (Match Center)
│       ├── previa | en-vivo | cronica | estadisticas | alineaciones | galeria | video
├── /noticias
│   ├── /[categoria]                   (primer-equipo, femenino, academia, club, fundacion)
│   └── /[categoria]/[slug-noticia]
├── /multimedia
│   ├── /videos/[slug]
│   ├── /galerias/[slug]
│   └── /platzi-fc-tv                  (contenido premium, requiere login)
├── /entradas
│   ├── /partidos                      (venta por partido)
│   ├── /abonos                        (tipos, precios, renovación)
│   ├── /hospitality-vip
│   ├── /mapa-estadio                  (selector de asiento)
│   └── /faq-acceso
├── /socios-aficionados
│   ├── /hazte-socio
│   ├── /beneficios
│   ├── /penas                         (peñas: buscador geolocalizado)
│   └── /mi-cuenta                     (área privada)
│       ├── /perfil | /mis-entradas | /mis-pedidos | /mi-abono | /preferencias
├── /tienda  → tienda.platzifc.com (subdominio)
│   ├── /equipaciones | /entrenamiento | /moda | /accesorios | /personalizacion
│   ├── /[categoria]/[slug-producto]
│   ├── /carrito | /checkout
├── /club
│   ├── /historia                      (cronología)
│   ├── /palmares
│   ├── /leyendas/[slug]
│   ├── /estadio                       (info, cómo llegar, tour)
│   │   └── /tour-museo                (venta de entradas)
│   ├── /directiva-organigrama
│   ├── /transparencia                 (informes, estatutos)
│   └── /fundacion
├── /patrocinadores
├── /sala-de-prensa                    (acreditaciones, kits de prensa)
├── /empleo
└── /legal (privacidad, cookies, términos, accesibilidad)
```

**Transversal:** selector de idioma (`/es`, `/en`), búsqueda global y login SSO persistente en el header.

---

## 2. Estructura de la página de inicio (wireframe textual)

| # | Bloque | Contenido | Tipo |
|---|---|---|---|
| 0 | **Barra superior** | Idioma · Login/Mi cuenta · Tienda · Entradas (CTA) | Global |
| 1 | **Header + mega-menú** | Equipos, Partidos, Noticias, Multimedia, Entradas, Club | Global |
| 2 | **Alerta contextual** (opcional) | "Partido en vivo", última hora o renovación de abonos | Condicional |
| 3 | **Hero** | Carrusel de 3–5 historias destacadas (noticia/vídeo/campaña) con CTA | CMS editorial |
| 4 | **Match strip** | Próximo partido (escudos, fecha, cuenta atrás, CTA de entradas), último resultado y siguiente partido. En día de partido pasa a **marcador en vivo** | Dinámico (API de datos) |
| 5 | **Últimas noticias** | Grid de 6–8 tarjetas con filtro rápido por equipo | Dinámico (CMS) |
| 6 | **Clasificación resumida** | 5 posiciones alrededor del club, enlace a la tabla completa | Dinámico (API) |
| 7 | **Vídeos destacados** | Carrusel horizontal (resúmenes, ruedas de prensa, entrenamientos) | CMS + OTT |
| 8 | **Banner comercial: Tienda** | Nueva equipación o producto destacado | CMS comercial |
| 9 | **Plantilla destacada / jugador del mes** | Carrusel de jugadores con enlace a su ficha | Dinámico |
| 10 | **Entradas y abonos** | Bloque de próximos partidos en casa con disponibilidad | Integración ticketing |
| 11 | **Femenino / Academia** | Noticias y resultados de otros equipos | Dinámico |
| 12 | **Club y Fundación** | Historia, estadio/tour, acción social | Estático/CMS |
| 13 | **Socios / registro** | CTA para crear Platzi FC ID y newsletter | Formulario |
| 14 | **Patrocinadores** | Logotipos por niveles | CMS |
| 15 | **Footer** | Sitemap resumido, apps, redes sociales, legal, contacto | Global |

**Regla:** los bloques 4, 6 y 10 cambian de estado según el contexto del partido (pre / en vivo / post).

---

## 3. Funcionalidades core por sección

### Primer Equipo / Plantilla
- Listado filtrable por posición, equipo y temporada; vista en grid o lista.
- Ficha de jugador con datos estáticos (bio, dorsal, nacionalidad, trayectoria) y dinámicos (estadísticas de la temporada, histórico y últimos partidos).
- Comparador de jugadores (fase 2).
- Contenido relacionado automático (noticias y vídeos etiquetados con el jugador).

### Partidos / Match Center
- Calendario filtrable por equipo y competición, con exportación a iCal/Google.
- Integración con un proveedor de datos deportivos (Opta, Stats Perform, Sportmonks…) mediante API o webhooks.
- Live: minuto a minuto, eventos, alineaciones, estadísticas en tiempo real (WebSocket/SSE) y mapa de tiros (fase 2).
- Pestañas con estado: previa, en vivo y crónica.
- Clasificaciones por competición con caché corta.

### Noticias / Multimedia
- CMS headless con taxonomías (categoría, equipo, jugador, partido, competición).
- Plantillas de artículo con embeds (vídeo, galería, tweet, ficha de jugador).
- Reproductor de vídeo con DRM y paywall para el contenido premium (Platzi FC TV).
- Búsqueda full-text con facetas.

### Entradas / Abonos
- Integración con una plataforma de ticketing (Ticketmaster, Secutix o propia) mediante API.
- Mapa interactivo del estadio con selección de asiento y disponibilidad en tiempo real.
- Cola virtual para partidos de alta demanda.
- Flujo de renovación de abonos y cesión o reventa oficial de asiento.
- Entradas digitales (wallet Apple/Google).

### Tienda
- E-commerce desacoplado (Shopify Plus, Salesforce Commerce o similar).
- Personalización de camiseta (nombre y dorsal) con previsualización.
- Catálogo con variantes (talla, versión jugador/aficionado) y stock por almacén.
- Pasarela de pago (Stripe/Adyen) con 3DS, multi-moneda y envíos internacionales.

### Socios / Área privada
- SSO único "Platzi FC ID" (OAuth2/OIDC) compartido por web, tienda, ticketing y app.
- Perfil, preferencias, consentimientos (RGPD), historial de pedidos y entradas.
- Niveles de membresía con contenido y beneficios condicionados (control de acceso por rol).
- Buscador de peñas con mapa geolocalizado.

### Club / Historia
- Mayormente estático y gestionado en el CMS.
- Timeline interactiva, palmarés por competición, fichas de leyendas.
- Venta de tour y museo (reutiliza el módulo de ticketing).

### Transversal
- i18n con URLs por idioma y hreflang.
- CDN y caché por tipo de contenido (estático: horas; noticias: minutos; live: sin caché o SSE).
- Analítica, gestor de consentimiento y tagging (GTM/server-side).
- Accesibilidad WCAG 2.2 AA.
- Notificaciones push (web/app) segmentadas por preferencias.

---

## 4. Fases del plan de trabajo (roadmap de arquitectura)

### Fase 0: Descubrimiento (semanas 1–2)
- Benchmark funcional de los 4 clubes: matriz de features y patrones de navegación.
- Entrevistas con stakeholders (comunicación, ticketing, retail, academia, comercial).
- Definir audiencias: socio local, aficionado internacional, comprador ocasional, prensa, padres de la academia.
- Inventario de sistemas existentes (ticketing, CRM, e-commerce, proveedor de datos).

### Fase 1: Inventario y modelo de contenidos (semanas 2–4)
- Auditoría de contenido existente: clasificar en conservar, migrar o eliminar.
- Definir los tipos de contenido y sus campos: `Jugador`, `Staff`, `Equipo`, `Temporada`, `Competición`, `Partido`, `EventoPartido`, `Noticia`, `Vídeo`, `Galería`, `Producto`, `Abono`, `Peña`, `Patrocinador`, `PáginaEstática`.
- Taxonomías y relaciones (p. ej. Noticia N:M Jugador, Partido N:1 Competición).
- Definir la fuente de verdad de cada entidad: CMS, proveedor de datos, ticketing o e-commerce.

### Fase 2: Arquitectura de información (semanas 4–6)
- Sitemap definitivo (punto 1) validado con card sorting y tree testing.
- Navegación global, mega-menú, breadcrumbs y navegación contextual por equipo.
- Wireframes textuales de las plantillas clave: Home, listado de plantilla, ficha de jugador, Match Center, artículo, selección de entradas, PDP de tienda, Mi cuenta.

### Fase 3: Rutas y URLs (semana 6)
- Convención: `/{lang}/{seccion}/{subseccion}/{slug}` en minúsculas, kebab-case y sin IDs visibles.
- Patrones:
  - `/es/equipos/primer-equipo/plantilla/{jugador}`
  - `/es/partidos/{temporada}/{local}-vs-{visitante}-{aaaa-mm-dd}`
  - `/es/noticias/{categoria}/{slug}`
- Subdominios: `tienda.`, `entradas.` (si el ticketing es externo) y `cuenta.` (SSO).
- Plan de redirecciones 301 desde las URLs antiguas, canonicals, hreflang y sitemap.xml por tipo de contenido.

### Fase 4: Arquitectura técnica e integraciones (semanas 6–9)
- Stack: frontend con SSR/ISR (Next.js o similar), CMS headless, BFF/API gateway y servicios externos.
- Contratos de API por integración: datos deportivos, ticketing, e-commerce, CRM, OTT y pagos.
- Estrategia de tiempo real para el live (WebSocket/SSE) y de caché por capa.
- Identidad: diseño del SSO, roles (anónimo, registrado, socio, premium, admin) y matriz de permisos.

### Fase 5: Estructura de base de datos (semanas 8–10)
- Modelo entidad-relación de los dominios propios (lo que no vive en el CMS ni en sistemas externos):
  - **Usuarios:** `usuario`, `perfil`, `consentimiento`, `membresia`, `preferencia_notificacion`.
  - **Deportivo (caché local del proveedor):** `equipo`, `jugador`, `temporada`, `competicion`, `partido`, `evento_partido`, `estadistica_jugador_partido`, `clasificacion`.
  - **Comercial (referencias externas):** `pedido_ref`, `entrada_ref`, `abono` y `asiento` (si se gestionan en propio).
- Índices por consulta crítica (partidos por temporada y equipo, estadísticas por jugador).
- Política de sincronización con los proveedores (webhooks o polling) y versionado del esquema.

### Fase 6: Validación y gobierno (semanas 10–12)
- Prototipo navegable de baja fidelidad para test de usabilidad en las tareas críticas (comprar entrada, ver resultado, encontrar un jugador, comprar camiseta).
- Documentación: diccionario de contenidos, guía editorial del CMS, catálogo de rutas y diagrama de integraciones.
- Backlog priorizado (MoSCoW) para pasar a diseño y desarrollo:
  - **MVP:** Home, Equipos, Partidos y Noticias.
  - **Fase 2:** Entradas, Tienda y SSO.
  - **Fase 3:** OTT premium, stats avanzadas y comparador.

**Entregables finales:** sitemap, modelo de contenidos, wireframes textuales, catálogo de URLs, diagrama de arquitectura de sistemas, ERD y backlog priorizado.

