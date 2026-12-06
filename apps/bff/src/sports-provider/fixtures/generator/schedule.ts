/**
 * Calendario a doble vuelta (método del círculo) y fechas en Europe/Madrid.
 */
export type Pairing = [home: number, away: number];

/** 38 jornadas de 10 partidos para 20 equipos (índices 0..19). */
export function roundRobin(teamCount: number): Pairing[][] {
  const ids = Array.from({ length: teamCount }, (_, i) => i);
  const firstHalf: Pairing[][] = [];
  for (let r = 0; r < teamCount - 1; r++) {
    const round: Pairing[] = [];
    for (let i = 0; i < teamCount / 2; i++) {
      const a = ids[i]!;
      const b = ids[teamCount - 1 - i]!;
      // Alterna localía para que cada equipo juegue 19 en casa en total.
      round.push((r + i) % 2 === 0 ? [a, b] : [b, a]);
    }
    firstHalf.push(round);
    ids.splice(1, 0, ids.pop()!);
  }
  const secondHalf = firstHalf.map((round) => round.map(([h, a]): Pairing => [a, h]));
  return [...firstHalf, ...secondHalf];
}

/** Fines de semana sin liga (parones de selecciones y Navidad). */
const BREAKS = new Set(['2026-09-05', '2026-10-10', '2026-11-14', '2026-12-26']);

/** Sábado de cada jornada: semanal desde el 2026-08-15 saltando los parones. 38 jornadas → última el 2027-05-29. */
export function roundSaturdays(rounds: number): string[] {
  const out: string[] = [];
  const d = new Date(Date.UTC(2026, 7, 15));
  while (out.length < rounds) {
    const iso = d.toISOString().slice(0, 10);
    if (!BREAKS.has(iso)) out.push(iso);
    d.setUTCDate(d.getUTCDate() + 7);
  }
  return out;
}

/** Convierte una fecha y hora locales de Madrid a ISO UTC. */
export function madridToUtc(date: string, time: string): string {
  const guess = new Date(`${date}T${time}:00Z`);
  const offset = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', timeZoneName: 'longOffset' })
    .formatToParts(guess)
    .find((p) => p.type === 'timeZoneName')!.value; // 'GMT+02:00'
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(offset);
  const minutes = m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  return new Date(guess.getTime() - minutes * 60_000).toISOString();
}

/** Horarios de una jornada: 5 partidos el sábado y 5 el domingo. */
export const SLOTS: readonly { dayOffset: 0 | 1; time: string }[] = [
  { dayOffset: 0, time: '16:00' },
  { dayOffset: 0, time: '16:00' },
  { dayOffset: 0, time: '18:30' },
  { dayOffset: 0, time: '21:00' },
  { dayOffset: 0, time: '21:00' },
  { dayOffset: 1, time: '16:00' },
  { dayOffset: 1, time: '16:00' },
  { dayOffset: 1, time: '18:30' },
  { dayOffset: 1, time: '21:00' },
  { dayOffset: 1, time: '21:00' },
];

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
