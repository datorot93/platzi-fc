import type { ElementType } from 'react';
import type { MatchSummary } from '@platzifc/types';
import { TeamCrest } from '../TeamCrest';

export interface MatchCardProps {
  match: MatchSummary;
  href: string;
  /** Fecha ya formateada en el idioma de la página. */
  dateLabel: string;
  statusLabel: string;
  /** Jornada ya traducida ("Jornada 5", "Matchday 5"). */
  roundLabel?: string;
  linkComponent?: ElementType;
}

const hasScore = (m: MatchSummary) => m.homeScore !== null && m.awayScore !== null;

/** Tarjeta de partido: equipos, marcador u hora, y enlace al Match Center. */
export function MatchCard({ match, href, dateLabel, statusLabel, roundLabel, linkComponent: LinkComponent = 'a' }: MatchCardProps) {
  return (
    <article className="rounded-lg border border-border bg-surface p-4">
      <p className="text-xs text-muted">
        {match.competition.name}
        {roundLabel ? ` · ${roundLabel}` : ''} · {statusLabel}
      </p>
      <LinkComponent
        href={href}
        className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
      >
        <span className="flex min-w-0 items-center justify-end gap-2 text-right font-semibold">
          <span className="truncate">{match.home.name}</span>
          <TeamCrest team={match.home} size={24} />
        </span>
        <span className="text-center text-lg font-bold tabular-nums">
          {hasScore(match) ? `${match.homeScore} – ${match.awayScore}` : <span className="text-sm font-medium">{dateLabel}</span>}
        </span>
        <span className="flex min-w-0 items-center gap-2 font-semibold">
          <TeamCrest team={match.away} size={24} />
          <span className="truncate">{match.away.name}</span>
        </span>
      </LinkComponent>
      {hasScore(match) && <p className="mt-2 text-center text-xs text-muted">{dateLabel}</p>}
      {match.venueName && <p className="mt-1 text-center text-xs text-muted">{match.venueName}</p>}
    </article>
  );
}
