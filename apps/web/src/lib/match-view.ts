import { getTranslations } from 'next-intl/server';
import type { Locale, MatchSummary } from '@platzifc/types';
import type { MatchCardProps } from '@platzifc/ui/MatchCard';
import { formatKickoff } from './format';

export const matchHref = (m: Pick<MatchSummary, 'seasonSlug' | 'slug'>) => `/partidos/${m.seasonSlug}/${m.slug}`;

/** Props de MatchCard ya traducidas. */
export async function matchCardProps(match: MatchSummary, locale: Locale): Promise<Omit<MatchCardProps, 'linkComponent'>> {
  const t = await getTranslations({ locale, namespace: 'data' });
  return {
    match,
    href: matchHref(match),
    dateLabel: formatKickoff(match.kickoffAt, locale),
    statusLabel: t(`status.${match.status}`),
    roundLabel: match.round ? t('match.round', { round: match.round }) : undefined,
  };
}

/** Textos de la columna de forma de StandingsTable. */
export async function formLabels(locale: Locale) {
  const t = await getTranslations({ locale, namespace: 'data.form' });
  const r = (k: 'W' | 'D' | 'L') => ({ short: t(`${k}.short`), long: t(`${k}.long`) });
  return { W: r('W'), D: r('D'), L: r('L'), order: t('order') };
}

/** Cabeceras traducidas de StandingsTable. */
export async function standingsHeaders(locale: Locale) {
  const t = await getTranslations({ locale, namespace: 'data.table' });
  const keys = ['position', 'team', 'played', 'won', 'drawn', 'lost', 'goalsFor', 'goalsAgainst', 'goalDiff', 'points', 'form'] as const;
  return Object.fromEntries(keys.map((k) => [k, t(k)])) as Record<(typeof keys)[number], string>;
}
