/**
 * Genera la temporada ficticia del proveedor simulado:
 *   apps/bff/fixtures/season-2026-27.json y apps/web/public/crests/{slug}.svg
 * Determinista: ejecutarlo dos veces no produce cambios.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { crestSvg, generateSeason } from '../src/sports-provider/fixtures/generator';

const root = resolve(__dirname, '..');
const dump = generateSeason({ seed: 2026, cutoff: '2026-12-05T00:00:00+01:00' });

mkdirSync(join(root, 'fixtures'), { recursive: true });
writeFileSync(join(root, 'fixtures/season-2026-27.json'), `${JSON.stringify(dump, null, 2)}\n`);

const crests = resolve(root, '../web/public/crests');
mkdirSync(crests, { recursive: true });
for (const t of dump.teams) writeFileSync(join(crests, `${t.slug}.svg`), crestSvg({ shortName: t.short_code, colors: t.colors }));

const finished = dump.fixtures.filter((f) => f.state === 'FT').length;
console.log(`Temporada generada: ${dump.teams.length} equipos, ${dump.players.length} jugadores, ${dump.fixtures.length} partidos (${finished} terminados).`);
