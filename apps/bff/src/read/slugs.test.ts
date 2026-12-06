import { describe, expect, it } from 'vitest';
import { competitionSlug, matchSlug, parseMatchSlug, seasonNameFromSlug, seasonSlug } from './slugs';

describe('slugs', () => {
  it('convierte el nombre de la temporada en slug y vuelta', () => {
    expect(seasonSlug('2026/27')).toBe('2026-27');
    expect(seasonNameFromSlug('2026-27')).toBe('2026/27');
  });

  it('usa la fecha de Madrid en el slug del partido', () => {
    expect(matchSlug('platzi-fc', 'union-ribera', new Date('2026-10-03T22:30:00Z'))).toBe('platzi-fc-vs-union-ribera-2026-10-04');
  });

  it('descompone un slug de partido', () => {
    expect(parseMatchSlug('platzi-fc-vs-union-ribera-2026-10-04')).toEqual({ homeSlug: 'platzi-fc', awaySlug: 'union-ribera', date: '2026-10-04' });
    expect(parseMatchSlug('foo')).toBeNull();
  });

  it('deriva el slug de la competición de su nombre corto', () => {
    expect(competitionSlug('Liga')).toBe('liga');
  });
});
