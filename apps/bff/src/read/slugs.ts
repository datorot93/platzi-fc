/** '2026/27' → '2026-27' */
export const seasonSlug = (name: string): string => name.replace('/', '-');
/** '2026-27' → '2026/27' */
export const seasonNameFromSlug = (slug: string): string => slug.replace('-', '/');

/** Slug de competición derivado de su nombre corto: 'Liga' → 'liga'. */
export function competitionSlug(shortName: string): string {
  return shortName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Fecha (aaaa-mm-dd) en Europe/Madrid. */
export function madridDate(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** '{local}-vs-{visitante}-{aaaa-mm-dd}' (arquitectura, Fase 3), con la fecha de Madrid. */
export function matchSlug(homeSlug: string, awaySlug: string, kickoffAt: Date): string {
  return `${homeSlug}-vs-${awaySlug}-${madridDate(kickoffAt)}`;
}

export function parseMatchSlug(slug: string): { homeSlug: string; awaySlug: string; date: string } | null {
  const m = /^(.+)-vs-(.+)-(\d{4}-\d{2}-\d{2})$/.exec(slug);
  return m ? { homeSlug: m[1]!, awaySlug: m[2]!, date: m[3]! } : null;
}
