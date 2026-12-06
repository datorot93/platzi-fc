import clsx from 'clsx';
import type { TeamRef } from '@platzifc/types';

export interface TeamCrestProps {
  team: Pick<TeamRef, 'shortName' | 'crestUrl'>;
  size?: 24 | 40 | 64;
  className?: string;
}

/** Escudo decorativo: el nombre del equipo siempre aparece al lado como texto. */
export function TeamCrest({ team, size = 40, className }: TeamCrestProps) {
  if (team.crestUrl) {
    return <img src={team.crestUrl} alt="" width={size} height={size} className={clsx('shrink-0 object-contain', className)} />;
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={clsx('inline-flex shrink-0 items-center justify-center rounded-full bg-brand-navy text-[0.625rem] font-bold text-white', className)}
    >
      {team.shortName}
    </span>
  );
}
