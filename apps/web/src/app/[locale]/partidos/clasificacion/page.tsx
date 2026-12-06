import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import type { HomeSummary, Locale } from '@platzifc/types';
import { PageShell, Unavailable } from '@/components/PageShell';
import { redirect } from '@/i18n/navigation';
import { bffGet } from '@/lib/bff';
import { getCrumbs } from '@/lib/crumbs';

export const revalidate = 60;
const SEGMENTS = ['partidos', 'clasificacion'];

interface Props {
  params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return { title: (await getCrumbs(locale, SEGMENTS)).at(-1)?.label };
}

/** "Clasificación" del menú: lleva a la clasificación de la liga en curso. */
export default async function StandingsIndexPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const summary = await bffGet<HomeSummary>('/v1/home/summary', { tags: ['home'], revalidate: 60 });
  const slug = summary.ok ? summary.data.standings?.competition.slug : undefined;
  if (slug) redirect({ href: `/partidos/clasificacion/${slug}`, locale });

  const crumbs = await getCrumbs(locale, SEGMENTS);
  return (
    <PageShell crumbs={crumbs} title={crumbs.at(-1)?.label ?? ''}>
      <Unavailable />
    </PageShell>
  );
}
