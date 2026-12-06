import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { StandingsTable } from '@platzifc/ui/StandingsTable';
import type { Locale, StandingsResponse } from '@platzifc/types';
import { PageShell, Unavailable } from '@/components/PageShell';
import { bffGet } from '@/lib/bff';
import { getCrumbs } from '@/lib/crumbs';
import { formLabels, standingsHeaders } from '@/lib/match-view';

export const revalidate = 60;

interface Props {
  params: Promise<{ locale: Locale; competicion: string }>;
}

const getStandings = (slug: string) =>
  bffGet<StandingsResponse>(`/v1/competitions/${encodeURIComponent(slug)}/standings`, { tags: ['standings'], revalidate: 60 });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { competicion } = await params;
  const s = await getStandings(competicion);
  return s.ok ? { title: s.data.competition.name } : {};
}

export default async function StandingsPage({ params }: Props) {
  const { locale, competicion } = await params;
  setRequestLocale(locale);
  const [standings, t] = await Promise.all([getStandings(competicion), getTranslations('data.table')]);
  if (!standings.ok && standings.reason === 'not_found') notFound();
  const crumbs = await getCrumbs(locale, ['partidos', 'clasificacion', competicion], standings.ok ? standings.data.competition.name : undefined);

  return (
    <PageShell crumbs={crumbs} title={crumbs.at(-1)?.label ?? ''}>
      {!standings.ok ? (
        <Unavailable />
      ) : (
        <StandingsTable
          rows={standings.data.rows}
          caption={t('caption', { competition: standings.data.competition.name, season: standings.data.seasonSlug.replace('-', '/') })}
          headers={await standingsHeaders(locale)}
          formLabels={await formLabels(locale)}
        />
      )}
    </PageShell>
  );
}
