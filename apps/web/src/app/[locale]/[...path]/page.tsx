import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Breadcrumbs } from '@platzifc/ui/Breadcrumbs';
import { PagePlaceholder } from '@platzifc/ui/PagePlaceholder';
import type { NavLink } from '@platzifc/types';
import { Link } from '@/i18n/navigation';
import { decodeSegments, resolveRoute, type ResolvedCrumb } from '@/lib/routes';

interface Props {
  params: Promise<{ locale: string; path: string[] }>;
}

async function translateCrumbs(locale: string, crumbs: ResolvedCrumb[]): Promise<NavLink[]> {
  const t = await getTranslations({ locale, namespace: 'nav' });
  return crumbs.map((c) => ({ href: c.href, label: c.label ?? t(c.labelKey ?? 'home') }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, path } = await params;
  const route = resolveRoute(decodeSegments(path));
  if (!route) return {};
  const crumbs = await translateCrumbs(locale, route.crumbs);
  return { title: crumbs.at(-1)?.label };
}

/**
 * Página vacía para cualquier ruta del sitemap que aún no tenga página propia.
 * Las páginas reales se añaden como rutas específicas, que Next prioriza sobre este catch-all.
 */
export default async function SitemapPlaceholderPage({ params }: Props) {
  const { locale, path } = await params;
  setRequestLocale(locale);

  const route = resolveRoute(decodeSegments(path));
  if (!route) notFound();

  const [crumbs, t] = await Promise.all([
    translateCrumbs(locale, route.crumbs),
    getTranslations({ locale }),
  ]);

  return (
    <PagePlaceholder
      title={crumbs.at(-1)?.label ?? ''}
      description={t('placeholder.description')}
      breadcrumbs={<Breadcrumbs items={crumbs} label={t('breadcrumbs.label')} linkComponent={Link} />}
    />
  );
}
