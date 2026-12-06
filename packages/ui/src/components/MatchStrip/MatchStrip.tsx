import type { ElementType } from 'react';
import { MatchCard, type MatchCardProps } from '../MatchCard';

export interface MatchStripProps {
  next?: Omit<MatchCardProps, 'linkComponent'>;
  last?: Omit<MatchCardProps, 'linkComponent'>;
  labels: { title: string; next: string; last: string };
  linkComponent?: ElementType;
}

/** Bloque 4 de la home: próximo partido y último resultado. */
export function MatchStrip({ next, last, labels, linkComponent }: MatchStripProps) {
  return (
    <section aria-label={labels.title} className="grid gap-4 md:grid-cols-2">
      {next && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{labels.next}</h2>
          <MatchCard {...next} linkComponent={linkComponent} />
        </div>
      )}
      {last && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{labels.last}</h2>
          <MatchCard {...last} linkComponent={linkComponent} />
        </div>
      )}
    </section>
  );
}
