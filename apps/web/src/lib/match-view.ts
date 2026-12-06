import { getTranslations } from 'next-intl/server';
import type { Locale, MatchSummary } from '@platzifc/types';
import type { MatchCardProps } from '@platzifc/ui/MatchCard';
import { formatKickoff } from './format';

export const matchHref = (m: Pick<MatchSummary, 'seasonSlug' | 'slug'>) => `/partidos/${m.seasonSlug}/${m.slug}`;

/** Props de MatchCard ya traducidas. */
export async function matchCardProps(match: MatchSummary, locale: Locale): Promise<Omit<MatchCardProps, 'linkComponent'>> {
  const t = await getTranslations({ locale, namespace: 'data.status' });
  return { match, href: matchHref(match), dateLabel: formatKickoff(match.kickoffAt, locale), statusLabel: t(match.status) };
}

/** Cabeceras traducidas de StandingsTable. */
export async function standingsHeaders(locale: Locale) {
  const t = await getTranslations({ locale, namespace: 'data.table' });
  const keys = ['position', 'team', 'played', 'won', 'drawn', 'lost', 'goalsFor', 'goalsAgainst', 'goalDiff', 'points', 'form'] as const;
  return Object.fromEntries(keys.map((k) => [k, t(k)])) as Record<(typeof keys)[number], string>;
}
