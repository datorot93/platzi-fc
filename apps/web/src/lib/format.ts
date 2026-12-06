import type { Locale } from '@platzifc/types';

/** Fecha y hora de un partido en Europe/Madrid: 'dom 4 oct · 00:30'. */
export function formatKickoff(iso: string, locale: Locale): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat(locale, { timeZone: 'Europe/Madrid', weekday: 'short', day: 'numeric', month: 'short' }).format(d);
  const time = new Intl.DateTimeFormat(locale, { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  return `${date} · ${time}`;
}

/** Fecha larga (aaaa-mm-dd → '15 ene 2027'). */
export function formatDate(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${isoDate}T00:00:00Z`));
}
