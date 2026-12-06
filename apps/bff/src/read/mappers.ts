import type { StandingRow } from '@platzifc/types';

/** Ventana de `size` filas centrada en el club propio, ajustada a los extremos de la tabla. */
export function aroundOwnClub(rows: StandingRow[], size = 5): StandingRow[] {
  const idx = rows.findIndex((r) => r.team.isOwnClub);
  if (idx === -1) return rows.slice(0, size);
  const start = Math.max(0, Math.min(idx - Math.floor(size / 2), rows.length - size));
  return rows.slice(start, start + size);
}

export function playerName(p: { known_as: string | null; first_name: string; last_name: string }): string {
  return p.known_as ?? `${p.first_name} ${p.last_name}`;
}
