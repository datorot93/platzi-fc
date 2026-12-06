/**
 * Árbol del sitemap (platzi-fc-arquitectura-web.md, sección 1).
 * Única fuente de verdad para el header, el footer, las migas de pan y las páginas vacías.
 * Los segmentos son literales de URL; los dinámicos coinciden con cualquier valor.
 */
export interface RouteNode {
  /** Segmento de URL ('equipos') o nombre del parámetro si es dinámico ('slug-jugador'). */
  segment: string;
  /** Clave dentro del namespace 'nav' de los mensajes. */
  labelKey: string;
  /** Coincide con cualquier segmento (o solo con los que cumplan pattern). */
  dynamic?: boolean;
  /** Restringe qué segmentos acepta un nodo dinámico. */
  pattern?: RegExp;
  /** URL absoluta externa; no se resuelve como página. */
  external?: string;
  children?: RouteNode[];
}

const page = (segment: string, labelKey: string, children?: RouteNode[]): RouteNode =>
  children ? { segment, labelKey, children } : { segment, labelKey };

const param = (segment: string, labelKey: string, children?: RouteNode[], pattern?: RegExp): RouteNode => ({
  ...page(segment, labelKey, children),
  dynamic: true,
  ...(pattern ? { pattern } : {}),
});

/** Temporada en URL: '2027-28'. Evita que cualquier segmento bajo /partidos sea una página. */
export const SEASON_SLUG = /^\d{4}-\d{2}$/;

/** Estructura compartida por primer equipo y femenino. */
const teamChildren = (): RouteNode[] => [
  page('plantilla', 'plantilla', [param('slug-jugador', 'jugador')]),
  page('cuerpo-tecnico', 'cuerpoTecnico', [param('slug-staff', 'miembroStaff')]),
  page('estadisticas', 'estadisticas'),
  page('lesionados-sancionados', 'lesionadosSancionados'),
];

const newsCategory = (segment: string, labelKey: string): RouteNode =>
  page(segment, labelKey, [param('slug-noticia', 'noticia')]);

export const sitemap: RouteNode[] = [
  page('equipos', 'equipos', [
    page('primer-equipo', 'primerEquipo', teamChildren()),
    page('femenino', 'femenino', teamChildren()),
    page('filial', 'filial'),
    page('academia', 'academia', [
      page('categorias', 'categorias', [param('sub-xx', 'categoria')]),
      page('metodologia', 'metodologia'),
      page('pruebas-captacion', 'pruebasCaptacion'),
      page('escuelas-campus', 'escuelasCampus'),
    ]),
  ]),
  page('partidos', 'partidos', [
    page('calendario', 'calendario'),
    page('resultados', 'resultados'),
    page('clasificacion', 'clasificacion', [param('competicion', 'competicion')]),
    param(
      'temporada',
      'temporada',
      [
        param('slug-partido', 'partido', [
          page('previa', 'previa'),
          page('en-vivo', 'enVivo'),
          page('cronica', 'cronica'),
          page('estadisticas', 'estadisticas'),
          page('alineaciones', 'alineaciones'),
          page('galeria', 'galeria'),
          page('video', 'video'),
        ]),
      ],
      SEASON_SLUG,
    ),
  ]),
  page('noticias', 'noticias', [
    newsCategory('primer-equipo', 'primerEquipo'),
    newsCategory('femenino', 'femenino'),
    newsCategory('academia', 'academia'),
    newsCategory('club', 'club'),
    newsCategory('fundacion', 'fundacion'),
  ]),
  page('multimedia', 'multimedia', [
    page('videos', 'videos', [param('slug', 'videoItem')]),
    page('galerias', 'galerias', [param('slug', 'galeriaItem')]),
    page('platzi-fc-tv', 'platziFcTv'),
  ]),
  page('entradas', 'entradas', [
    page('partidos', 'partidos'),
    page('abonos', 'abonos'),
    page('hospitality-vip', 'hospitalityVip'),
    page('mapa-estadio', 'mapaEstadio'),
    page('faq-acceso', 'faqAcceso'),
  ]),
  page('socios-aficionados', 'sociosAficionados', [
    page('hazte-socio', 'hazteSocio'),
    page('beneficios', 'beneficios'),
    page('penas', 'penas'),
    page('mi-cuenta', 'miCuenta', [
      page('perfil', 'perfil'),
      page('mis-entradas', 'misEntradas'),
      page('mis-pedidos', 'misPedidos'),
      page('mi-abono', 'miAbono'),
      page('preferencias', 'preferencias'),
    ]),
  ]),
  { segment: 'tienda', labelKey: 'tienda', external: 'https://tienda.platzifc.com' },
  page('club', 'club', [
    page('historia', 'historia'),
    page('palmares', 'palmares'),
    page('leyendas', 'leyendas', [param('slug', 'leyenda')]),
    page('estadio', 'estadio', [page('tour-museo', 'tourMuseo')]),
    page('directiva-organigrama', 'directivaOrganigrama'),
    page('transparencia', 'transparencia'),
    page('fundacion', 'fundacion'),
  ]),
  page('patrocinadores', 'patrocinadores'),
  page('sala-de-prensa', 'salaDePrensa'),
  page('empleo', 'empleo'),
  page('legal', 'legal', [
    page('privacidad', 'privacidad'),
    page('cookies', 'cookies'),
    page('terminos', 'terminos'),
    page('accesibilidad', 'accesibilidad'),
  ]),
];

/** Secciones del mega-menú del header, en orden (home, bloque 1). */
export const headerSections: string[] = ['equipos', 'partidos', 'noticias', 'multimedia', 'entradas', 'club'];
