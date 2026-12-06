/**
 * Captura respuestas del BFF real para el BFF falso de los e2e:
 *   node e2e/mock-bff/capture.mjs [http://localhost:4000]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = join(dirname(fileURLToPath(import.meta.url)), 'data');
const BFF = process.argv[2] ?? 'http://localhost:4000';
mkdirSync(DATA, { recursive: true });

async function get(path) {
  const res = await fetch(`${BFF}${path}`);
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return res.json();
}
const save = (file, data) => writeFileSync(join(DATA, file), `${JSON.stringify(data, null, 2)}\n`);

const home = await get('/v1/home/summary');
save('home.json', home);
const squad = await get('/v1/teams/own/squad');
save('squad.json', squad);
const scheduled = await get('/v1/matches?status=scheduled');
const finished = await get('/v1/matches?status=finished');
save('matches-scheduled.json', scheduled.slice(0, 3));
save('matches-finished.json', finished.slice(0, 3));
for (const m of finished.slice(0, 1)) save(`match-${m.seasonSlug}-${m.slug}.json`, await get(`/v1/matches/${m.seasonSlug}/${m.slug}`));
save(`standings-${home.standings.competition.slug}.json`, await get(`/v1/competitions/${home.standings.competition.slug}/standings`));
// Un delantero (con goles) para la ficha.
const forward = squad.players.find((p) => p.position === 'forward');
save(`player-${forward.slug}.json`, await get(`/v1/players/${forward.slug}`));
console.log('Capturado en', DATA);
