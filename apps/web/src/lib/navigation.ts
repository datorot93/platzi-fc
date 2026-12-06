import type { NavLink, NavSection } from '@platzifc/types';
import { sitemap, type RouteNode } from '@/config/sitemap';

type Translate = (labelKey: string) => string;

function findTopLevel(segment: string): RouteNode {
  const node = sitemap.find((n) => n.segment === segment);
  if (!node) throw new Error(`Sección desconocida en el sitemap: ${segment}`);
  return node;
}

/** Enlace a una sección de primer nivel (externa si el nodo lo es). */
export function topLevelLink(segment: string, t: Translate): NavLink {
  const node = findTopLevel(segment);
  return node.external
    ? { label: t(node.labelKey), href: node.external, external: true }
    : { label: t(node.labelKey), href: `/${node.segment}` };
}

/** Secciones de navegación con sus hijos directos estáticos (los dinámicos no se listan). */
export function navSections(segments: string[], t: Translate): NavSection[] {
  return segments.map((segment) => {
    const node = findTopLevel(segment);
    const base = `/${node.segment}`;
    return {
      label: t(node.labelKey),
      href: node.external ?? base,
      links: (node.children ?? [])
        .filter((c) => !c.dynamic && !c.external)
        .map((c) => ({ label: t(c.labelKey), href: `${base}/${c.segment}` })),
    };
  });
}
