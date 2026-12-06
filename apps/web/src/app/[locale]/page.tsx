import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Container } from '@platzifc/ui/Container';
import { Heading } from '@platzifc/ui/Heading';
import { MatchStrip } from '@platzifc/ui/MatchStrip';
import { StandingsTable } from '@platzifc/ui/StandingsTable';
import type { HomeSummary, Locale } from '@platzifc/types';
import { Unavailable } from '@/components/PageShell';
import { Link } from '@/i18n/navigation';
import { bffGet } from '@/lib/bff';
import { matchCardProps, standingsHeaders } from '@/lib/match-view';

export const revalidate = 60;

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tMatch, tTable, summary] = await Promise.all([
    getTranslations('home'),
    getTranslations('data.match'),
    getTranslations('data.table'),
    bffGet<HomeSummary>('/v1/home/summary', { tags: ['home'], revalidate: 60 }),
  ]);

  return (
    <Container className="py-16">
      <Heading level={1}>{t('title')}</Heading>
      <p className="mt-4 text-lg text-muted">{t('tagline')}</p>
      <div className="mt-10 space-y-10">
        {!summary.ok ? (
          <Unavailable />
        ) : (
          <>
            {/* Bloque 4: match strip */}
            <MatchStrip
              labels={{ title: tMatch('title'), next: tMatch('next'), last: tMatch('last') }}
              next={summary.data.nextMatch ? await matchCardProps(summary.data.nextMatch, locale) : undefined}
              last={summary.data.lastMatch ? await matchCardProps(summary.data.lastMatch, locale) : undefined}
              linkComponent={Link}
            />
            {/* Bloque 6: clasificación resumida */}
            {summary.data.standings && (
              <section className="max-w-xl space-y-3">
                <StandingsTable
                  rows={summary.data.standings.rows}
                  caption={tTable('captionShort')}
                  headers={await standingsHeaders(locale)}
                  compact
                />
                <Link
                  href={`/partidos/clasificacion/${summary.data.standings.competition.slug}`}
                  className="inline-block font-semibold text-brand-navy underline underline-offset-4"
                >
                  {tTable('fullTable')}
                </Link>
              </section>
            )}
          </>
        )}
      </div>
    </Container>
  );
}
