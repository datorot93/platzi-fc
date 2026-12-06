/**
 * BFF falso para los e2e: sirve respuestas de muestra con los contratos de @platzifc/types,
 * para que la CI no necesite base de datos. Los JSON se capturaron del BFF real
 * (`node e2e/mock-bff/capture.mjs`) más un jugador con tildes para el caso de los slugs.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolveDataFile } from './resolve.mjs';

const PORT = Number(process.env.MOCK_BFF_PORT ?? 3200);

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = resolveDataFile(url.pathname, url.search);
  if (!path || !existsSync(path)) {
    res.writeHead(404, { 'content-type': 'application/json' }).end('{"statusCode":404}');
    return;
  }
  res.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync(path));
}).listen(PORT, '127.0.0.1', () => console.log(`mock BFF en :${PORT}`));
