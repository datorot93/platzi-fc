import { getTranslations } from 'next-intl/server';
import type { NavLink } from '@platzifc/types';
import { decodeSegments, resolveRoute, type ResolvedCrumb } from './routes';

export async function translateCrumbs(locale: string, crumbs: ResolvedCrumb[]): Promise<NavLink[]> {
  const t = await getTranslations({ locale, namespace: 'nav' });
  return crumbs.map((c) => ({ href: c.href, label: c.label ?? t(c.labelKey ?? 'home') }));
}

/**
 * Migas de pan de una ruta del sitemap. `lastLabel` sustituye la última (p. ej. el nombre real del jugador).
 * Devuelve [] si la ruta no está en el sitemap.
 */
export async function getCrumbs(locale: string, segments: string[], lastLabel?: string): Promise<NavLink[]> {
  const route = resolveRoute(decodeSegments(segments));
  if (!route) return [];
  const crumbs = await translateCrumbs(locale, route.crumbs);
  const last = crumbs.at(-1);
  if (last && lastLabel) last.label = lastLabel;
  return crumbs;
}
