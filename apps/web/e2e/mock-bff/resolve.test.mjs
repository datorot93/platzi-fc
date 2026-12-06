import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DATA, resolveDataFile } from './resolve.mjs';

describe('resolveDataFile (BFF falso)', () => {
  it('resuelve las rutas de la API a ficheros de datos', () => {
    expect(resolveDataFile('/v1/home/summary', '')).toBe(join(DATA, 'home.json'));
    expect(resolveDataFile('/v1/matches', '?status=finished')).toBe(join(DATA, 'matches-finished.json'));
    expect(resolveDataFile('/v1/players/pe%C3%B1a-and%C3%BA', '')).toBe(join(DATA, 'player-peña-andú.json'));
  });

  it('no sale nunca de la carpeta de datos', () => {
    for (const [path, search] of [
      ['/v1/matches', '?status=../../../../../package'],
      ['/v1/matches', '?status=..%2F..%2F..%2Fpackage'],
      ['/v1/players/..', ''],
      ['/v1/competitions/..%2F..%2Fx/standings', ''],
      ['/v1/matches/..%2F..%2F..%2F..%2F..%2Fpackage/x', ''],
    ]) {
      const file = resolveDataFile(path, search);
      expect(file === null || file.startsWith(DATA + sep), `${path}${search} → ${file}`).toBe(true);
    }
  });
});
