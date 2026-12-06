import type { StandingRow } from '@platzifc/types';
import { describe, expect, it } from 'vitest';
import { aroundOwnClub, playerName } from './mappers';

const table = (ownPosition: number): StandingRow[] =>
  Array.from({ length: 20 }, (_, i) => ({
    position: i + 1,
    team: { slug: `t${i + 1}`, name: `T${i + 1}`, shortName: 'T', crestUrl: null, isOwnClub: i + 1 === ownPosition },
    played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, goalDiff: 0, points: 0, form: null,
  }));

const positions = (rows: StandingRow[]) => rows.map((r) => r.position);

describe('aroundOwnClub', () => {
  it('con el club primero muestra 1–5', () => expect(positions(aroundOwnClub(table(1)))).toEqual([1, 2, 3, 4, 5]));
  it('con el club último muestra 16–20', () => expect(positions(aroundOwnClub(table(20)))).toEqual([16, 17, 18, 19, 20]));
  it('con el club décimo muestra 8–12', () => expect(positions(aroundOwnClub(table(10)))).toEqual([8, 9, 10, 11, 12]));
});

describe('playerName', () => {
  it('prefiere el nombre deportivo', () => {
    expect(playerName({ known_as: 'Leo', first_name: 'Leonardo', last_name: 'Vega' })).toBe('Leo');
    expect(playerName({ known_as: null, first_name: 'Leonardo', last_name: 'Vega' })).toBe('Leonardo Vega');
  });
});
