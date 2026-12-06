import { getTranslations } from 'next-intl/server';
import { MatchCard } from '@platzifc/ui/MatchCard';
import type { Locale, MatchSummary } from '@platzifc/types';
import { PageShell, Unavailable } from '@/components/PageShell';
import { Link } from '@/i18n/navigation';
import { bffGet } from '@/lib/bff';
import { getCrumbs } from '@/lib/crumbs';
import { matchCardProps } from '@/lib/match-view';

/** Calendario (programados) o resultados (terminados) del club en la temporada actual. */
export async function MatchListPage({ locale, status }: { locale: Locale; status: 'scheduled' | 'finished' }) {
  const segments = ['partidos', status === 'scheduled' ? 'calendario' : 'resultados'];
  const [crumbs, t, matches] = await Promise.all([
    getCrumbs(locale, segments),
    getTranslations('data.match'),
    bffGet<MatchSummary[]>(`/v1/matches?status=${status}`, { tags: ['matches'], revalidate: 60 }),
  ]);
  const cards = matches.ok ? await Promise.all(matches.data.map((m) => matchCardProps(m, locale))) : [];

  return (
    <PageShell crumbs={crumbs} title={crumbs.at(-1)?.label ?? ''}>
      {!matches.ok ? (
        <Unavailable />
      ) : cards.length === 0 ? (
        <p className="text-muted">{t('empty')}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {cards.map((c) => (
            <li key={c.href}>
              <MatchCard {...c} linkComponent={Link} />
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
