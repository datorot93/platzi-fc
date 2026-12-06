import { Client } from 'pg';
import { describe, expect, it } from 'vitest';

/**
 * sports.recalculate_standings bajo concurrencia, contra la base real (necesita la temporada cargada):
 *   node --env-file=.env node_modules/vitest/vitest.mjs run src/ingestion/prisma/standings-recalc
 * Dos match.finished de la misma temporada a la vez no deben chocar en la PK de standings.
 */
describe.skipIf(!process.env.DATABASE_URL)('recalculate_standings (integración)', () => {
  it('dos recálculos simultáneos de la misma temporada no chocan', async () => {
    const a = new Client({ connectionString: process.env.DATABASE_URL });
    const b = new Client({ connectionString: process.env.DATABASE_URL });
    await Promise.all([a.connect(), b.connect()]);
    try {
      const { rows } = await a.query<{ id: string }>(
        `select s.id from sports.seasons s join sports.competitions c on c.id = s.competition_id where s.is_current and c.type = 'league' limit 1`,
      );
      const season = rows[0]!.id;
      await a.query('begin');
      await a.query('select sports.recalculate_standings($1)', [season]);
      await b.query('begin');
      // b queda esperando a que a confirme.
      const second = b.query('select sports.recalculate_standings($1)', [season]);
      await new Promise((r) => setTimeout(r, 1_500));
      await a.query('commit');
      await expect(second).resolves.toBeDefined();
      await b.query('commit');
      const { rows: n } = await a.query<{ n: number }>('select count(*)::int n from sports.standings where season_id = $1', [season]);
      expect(n[0]!.n).toBe(20);
    } finally {
      await a.query('rollback').catch(() => undefined);
      await b.query('rollback').catch(() => undefined);
      await Promise.all([a.end(), b.end()]);
    }
  }, 60_000);
});
