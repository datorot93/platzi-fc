import { sitemap, type RouteNode } from '@/config/sitemap';

export interface ResolvedCrumb {
  /** Clave de 'nav' para nodos estáticos; null en segmentos dinámicos. */
  labelKey: string | null;
  /** Texto literal para segmentos dinámicos; null en nodos estáticos. */
  label: string | null;
  /** Ruta sin prefijo de idioma (el Link de next-intl lo añade). */
  href: string;
}

export interface ResolvedRoute {
  node: RouteNode;
  crumbs: ResolvedCrumb[];
}

const SEASON = /^(\d{4})-(\d{2})$/;

/** 'luka-perez' → 'Luka Perez'; '2027-28' → '2027/28'. */
export function humanizeSlug(slug: string): string {
  const season = SEASON.exec(slug);
  if (season) return `${season[1]}/${season[2]}`;
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Resuelve los segmentos de URL contra el sitemap. En cada nivel gana el hijo
 * estático exacto y, si no hay, el primer hijo dinámico cuyo pattern (si tiene) acepte el segmento.
 * Devuelve null si no hay coincidencia o si el nodo final es externo.
 */
export function resolveRoute(segments: string[], tree: RouteNode[] = sitemap): ResolvedRoute | null {
  if (segments.length === 0) return null;

  const crumbs: ResolvedCrumb[] = [{ labelKey: 'home', label: null, href: '/' }];
  let level: RouteNode[] | undefined = tree;
  let node: RouteNode | undefined;
  let path = '';

  for (const segment of segments) {
    node =
      level?.find((n) => !n.dynamic && n.segment === segment) ??
      level?.find((n) => n.dynamic && (!n.pattern || n.pattern.test(segment)));
    if (!node) return null;
    path += `/${segment}`;
    crumbs.push(
      node.dynamic
        ? { labelKey: null, label: humanizeSlug(segment), href: path }
        : { labelKey: node.labelKey, label: null, href: path },
    );
    level = node.children;
  }

  if (!node || node.external) return null;
  return { node, crumbs };
}

/** Todas las labelKey del árbol (sin repetir), más 'home'. */
export function allLabelKeys(nodes: RouteNode[] = sitemap): string[] {
  const keys = new Set<string>(['home']);
  const walk = (list: RouteNode[]) => {
    for (const n of list) {
      keys.add(n.labelKey);
      if (n.children) walk(n.children);
    }
  };
  walk(nodes);
  return [...keys];
}

/** Next entrega los params codificados ('pe%C3%B1a'); los decodifica sin romper con secuencias inválidas. */
export function decodeSegments(segments: string[]): string[] {
  return segments.map((s) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  });
}
