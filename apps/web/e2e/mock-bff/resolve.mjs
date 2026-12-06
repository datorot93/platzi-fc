import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DATA = join(dirname(fileURLToPath(import.meta.url)), 'data');

/** Ruta de la API → fichero de datos. */
function fileFor(pathname, search) {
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

/** Ruta absoluta del fichero que responde a la petición, o null. Nunca sale de DATA. */
export function resolveDataFile(pathname, search) {
  let file;
  try {
    file = fileFor(pathname, search);
  } catch {
    return null; // %-encoding mal formado
  }
  if (!file || /[\\/]/.test(file)) return null;
  const path = resolve(DATA, file);
  return path.startsWith(DATA + sep) ? path : null;
}
