import type { MatchEventDto, MatchEventType } from '@platzifc/types';

export interface EventTimelineProps {
  events: MatchEventDto[];
  typeLabels: Record<MatchEventType, string>;
  homeName: string;
  awayName: string;
}

/** Minuto con añadido: 45+2'. */
export function formatMinute(minute: number, extra: number | null): string {
  return extra ? `${minute}+${extra}'` : `${minute}'`;
}

/** Minuto a minuto del partido, en orden cronológico. */
export function EventTimeline({ events, typeLabels, homeName, awayName }: EventTimelineProps) {
  return (
    <ol className="divide-y divide-border rounded-lg border border-border">
      {events.map((e, i) => (
        <li key={i} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2 text-sm">
          <span className="w-12 font-bold tabular-nums">{formatMinute(e.minute, e.extraMinute)}</span>
          <span className="font-semibold">{typeLabels[e.type]}</span>
          <span>
            {e.player?.name}
            {e.relatedPlayer && <span className="text-muted"> ({e.type === 'substitution' ? '↔ ' : ''}{e.relatedPlayer.name})</span>}
          </span>
          <span className="ml-auto text-muted">{e.side === 'home' ? homeName : awayName}</span>
        </li>
      ))}
    </ol>
  );
}
