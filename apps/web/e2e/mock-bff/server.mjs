/**
 * BFF falso para los e2e: sirve respuestas de muestra con los contratos de @platzifc/types,
 * para que la CI no necesite base de datos. Los JSON se capturaron del BFF real
 * (`node e2e/mock-bff/capture.mjs`) más un jugador con tildes para el caso de los slugs.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA = join(dirname(fileURLToPath(import.meta.url)), 'data');
const PORT = Number(process.env.MOCK_BFF_PORT ?? 3200);

/** Ruta de la API → fichero de datos. */
export function fileFor(pathname, search) {
  const p = decodeURIComponent(pathname);
  if (p === '/v1/home/summary') return 'home.json';
  if (p === '/v1/teams/own/squad') return 'squad.json';
  if (p === '/v1/matches') return `matches-${new URLSearchParams(search).get('status')}.json`;
  let m = /^\/v1\/players\/([^/]+)$/.exec(p);
  if (m) return `player-${m[1]}.json`;
  m = /^\/v1\/matches\/([^/]+)\/([^/]+)$/.exec(p);
  if (m) return `match-${m[1]}-${m[2]}.json`;
  m = /^\/v1\/competitions\/([^/]+)\/standings$/.exec(p);
  if (m) return `standings-${m[1]}.json`;
  return null;
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const file = fileFor(url.pathname, url.search);
  const path = file && join(DATA, file);
  if (!path || !existsSync(path)) {
    res.writeHead(404, { 'content-type': 'application/json' }).end('{"statusCode":404}');
    return;
  }
  res.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync(path));
}).listen(PORT, () => console.log(`mock BFF en :${PORT}`));
