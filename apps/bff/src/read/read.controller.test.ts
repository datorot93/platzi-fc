import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ReadController } from './read.controller';
import type { SportsReader } from './sports-reader';

const reader: SportsReader = {
  getSquad: async () => null,
  getPlayer: async () => null,
  listOwnMatches: async () => [],
  getMatch: async () => null,
  getStandings: async () => null,
  getHomeSummary: async () => ({ nextMatch: null, lastMatch: null, standings: null }),
};
const ctrl = new ReadController(reader);

describe('ReadController', () => {
  it('devuelve 404 si el jugador no existe', async () => {
    await expect(ctrl.player('no-existe')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('devuelve 404 si el partido o la clasificación no existen', async () => {
    await expect(ctrl.match('2026-27', 'x')).rejects.toBeInstanceOf(NotFoundException);
    await expect(ctrl.standings('copa')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rechaza un status inválido', async () => {
    await expect(ctrl.matches('foo')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lista partidos con un status válido', async () => {
    await expect(ctrl.matches('finished')).resolves.toEqual([]);
  });
});
