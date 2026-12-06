import { describe, expect, it } from 'vitest';
import { tagsFor } from './revalidation';

describe('tagsFor', () => {
  it('un partido terminado (o corregido) revalida también las fichas de jugador', () => {
    // Los goles y tarjetas de la temporada de cada jugador salen de los eventos del partido.
    expect(tagsFor('match.finished')).toEqual(expect.arrayContaining(['matches', 'home', 'standings', 'players']));
  });
});
