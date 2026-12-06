import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { EventTimeline } from '@platzifc/ui/EventTimeline';
import { Heading } from '@platzifc/ui/Heading';
import { Lineup } from '@platzifc/ui/Lineup';
import { TeamCrest } from '@platzifc/ui/TeamCrest';
import type { Locale, MatchDetail, MatchEventType, TeamMatchStats } from '@platzifc/types';
import { PageShell, Unavailable } from '@/components/PageShell';
import { SEASON_SLUG } from '@/config/sitemap';
import { bffGet } from '@/lib/bff';
import { getCrumbs } from '@/lib/crumbs';
import { formatKickoff } from '@/lib/format';

export const revalidate = 60;

interface Props {
  params: Promise<{ locale: Locale; temporada: string; partido: string }>;
}

const EVENT_TYPES: MatchEventType[] = ['goal', 'own_goal', 'penalty_goal', 'penalty_missed', 'yellow_card', 'red_card', 'substitution', 'var'];
const STATS: (keyof TeamMatchStats)[] = ['formation', 'possessionPct', 'shots', 'shotsOnTarget', 'corners', 'fouls', 'offsides'];
const STAT_LABEL: Record<keyof TeamMatchStats, string> = {
  formation: 'formation', possessionPct: 'possession', shots: 'shots', shotsOnTarget: 'shotsOnTarget', corners: 'corners', fouls: 'fouls', offsides: 'offsides',
};

/** La temporada se valida antes de llamar al BFF: /partidos/calendario/x no es un partido. */
async function getMatch(temporada: string, partido: string) {
  if (!SEASON_SLUG.test(temporada)) return null;
  return bffGet<MatchDetail>(`/v1/matches/${temporada}/${encodeURIComponent(decodeURIComponent(partido))}`, { tags: ['matches'], revalidate: 60 });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { temporada, partido } = await params;
  const m = await getMatch(temporada, partido);
  return m?.ok ? { title: `${m.data.home.name} – ${m.data.away.name}` } : {};
}

export default async function MatchCenterPage({ params }: Props) {
  const { locale, temporada, partido } = await params;
  setRequestLocale(locale);
  const match = await getMatch(temporada, partido);
  if (!match || (!match.ok && match.reason === 'not_found')) notFound();
  const t = await getTranslations('data');
  const title = match.ok ? `${match.data.home.name} – ${match.data.away.name}` : undefined;
  const crumbs = await getCrumbs(locale, ['partidos', temporada, partido], title);
  if (!match.ok) {
    return (
      <PageShell crumbs={crumbs} title={crumbs.at(-1)?.label ?? ''}>
        <Unavailable />
      </PageShell>
    );
  }

  const m = match.data;
  const score = m.homeScore !== null && m.awayScore !== null ? `${m.homeScore} – ${m.awayScore}` : formatKickoff(m.kickoffAt, locale);
  const typeLabels = Object.fromEntries(EVENT_TYPES.map((e) => [e, t(`events.${e}`)])) as Record<MatchEventType, string>;
  const statsRows = STATS.filter((k) => m.stats.home?.[k] != null || m.stats.away?.[k] != null);

  return (
    <PageShell crumbs={crumbs} title={`${m.home.name} – ${m.away.name}`}>
      <section aria-label={t('match.title')} className="-mt-2 rounded-lg bg-brand-navy p-6 text-white">
        <p className="text-center text-sm text-white/80">
          {m.competition.name}
          {m.round ? ` · ${t('match.round', { round: m.round })}` : ''} · {t(`status.${m.status}`)}
        </p>
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="flex flex-col items-center gap-2 text-center font-semibold">
            <TeamCrest team={m.home} size={64} />
            {m.home.name}
          </div>
          <p className="text-4xl font-extrabold tabular-nums">{score}</p>
          <div className="flex flex-col items-center gap-2 text-center font-semibold">
            <TeamCrest team={m.away} size={64} />
            {m.away.name}
          </div>
        </div>
        <dl className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm text-white/80">
          <div className="flex gap-1"><dt className="sr-only">{t('match.venue')}</dt><dd>{formatKickoff(m.kickoffAt, locale)}{m.venueName ? ` · ${m.venueName}` : ''}</dd></div>
          {m.referee && <div className="flex gap-1"><dt>{t('match.referee')}:</dt><dd>{m.referee}</dd></div>}
          {m.attendance !== null && <div className="flex gap-1"><dt>{t('match.attendance')}:</dt><dd>{m.attendance.toLocaleString(locale)}</dd></div>}
        </dl>
      </section>

      {m.status === 'finished' && (
        <div className="mt-10 space-y-10">
          <section>
            <Heading level={2} className="mb-4 text-2xl">{t('match.events')}</Heading>
            {m.events.length === 0 ? (
              <p className="text-muted">{t('match.noEvents')}</p>
            ) : (
              <EventTimeline events={m.events} typeLabels={typeLabels} homeName={m.home.name} awayName={m.away.name} />
            )}
          </section>
          <section>
            <Heading level={2} className="mb-4 text-2xl">{t('match.lineups')}</Heading>
            <div className="grid gap-4 md:grid-cols-2">
              {(['home', 'away'] as const).map((side) => (
                <Lineup
                  key={side}
                  title={m[side].name}
                  starters={m.lineups[side].filter((l) => l.isStarter)}
                  bench={m.lineups[side].filter((l) => !l.isStarter)}
                  labels={{ starters: t('match.starters'), bench: t('match.bench'), captain: t('match.captain') }}
                />
              ))}
            </div>
          </section>
          {statsRows.length > 0 && (
            <section>
              <Heading level={2} className="mb-4 text-2xl">{t('match.stats')}</Heading>
              <table className="w-full max-w-xl border-collapse text-sm">
                <caption className="sr-only">{t('match.stats')}</caption>
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="px-3 py-2 text-left">{m.home.shortName}</th>
                    <td />
                    <th scope="col" className="px-3 py-2 text-right">{m.away.shortName}</th>
                  </tr>
                </thead>
                <tbody>
                  {statsRows.map((k) => (
                    <tr key={k} className="border-b border-border last:border-0">
                      <td className="px-3 py-2 font-semibold tabular-nums">{m.stats.home?.[k] ?? '–'}</td>
                      <th scope="row" className="px-3 py-2 text-center font-normal text-muted">{t(`stats.${STAT_LABEL[k]}`)}</th>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums">{m.stats.away?.[k] ?? '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      )}
    </PageShell>
  );
}
