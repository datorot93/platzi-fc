import { useId } from 'react';
import type { LineupPlayer } from '@platzifc/types';

export interface LineupProps {
  title: string;
  starters: LineupPlayer[];
  bench: LineupPlayer[];
  labels: { starters: string; bench: string; captain: string };
}

function PlayerList({ id, players, captain }: { id: string; players: LineupPlayer[]; captain: string }) {
  return (
    <ul aria-labelledby={id} className="mt-1 space-y-1 text-sm">
      {players.map((p) => (
        <li key={p.player.slug} className="flex gap-2">
          <span className="w-6 text-right tabular-nums text-muted">{p.shirtNumber ?? ''}</span>
          <span>{p.player.name}</span>
          {p.positionLabel && <span className="text-muted">{p.positionLabel}</span>}
          {p.isCaptain && <span className="rounded bg-brand-green px-1 text-xs font-semibold text-brand-navy">{captain}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Alineación de un equipo: titulares y suplentes. */
export function Lineup({ title, starters, bench, labels }: LineupProps) {
  const id = useId();
  return (
    <section className="rounded-lg border border-border p-4">
      <h3 className="font-bold">{title}</h3>
      <h4 id={`${id}-s`} className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{labels.starters}</h4>
      <PlayerList id={`${id}-s`} players={starters} captain={labels.captain} />
      <h4 id={`${id}-b`} className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">{labels.bench}</h4>
      <PlayerList id={`${id}-b`} players={bench} captain={labels.captain} />
    </section>
  );
}
