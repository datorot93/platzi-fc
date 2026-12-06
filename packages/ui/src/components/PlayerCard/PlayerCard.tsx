import type { ElementType } from 'react';
import type { SquadPlayer } from '@platzifc/types';

export interface PlayerCardProps {
  player: SquadPlayer;
  href: string;
  positionLabel: string;
  linkComponent?: ElementType;
}

const initials = (name: string) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** Tarjeta de jugador de la plantilla con enlace a su ficha. */
export function PlayerCard({ player, href, positionLabel, linkComponent: LinkComponent = 'a' }: PlayerCardProps) {
  return (
    <LinkComponent
      href={href}
      className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3 hover:border-brand-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
    >
      {player.photoUrl ? (
        <img src={player.photoUrl} alt="" width={48} height={48} className="size-12 rounded-full object-cover" />
      ) : (
        <span aria-hidden="true" className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-alt font-bold text-brand-navy">
          {initials(player.name)}
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate font-semibold">
          <span className="tabular-nums text-muted">{player.shirtNumber ?? ''}</span> {player.name}
        </span>
        <span className="block text-sm text-muted">{positionLabel}</span>
      </span>
    </LinkComponent>
  );
}
