/**
 * Envía la temporada del proveedor simulado al webhook del BFF, firmando cada evento (plan-cc A.5.1).
 *   pnpm --filter @platzifc/bff ingest:fixtures
 *   pnpm --filter @platzifc/bff ingest:fixtures -- --only fixture-r05-03 --version 2 --drop-last-goal
 * La segunda forma simula una corrección del proveedor: reenvía un partido terminado con un gol menos.
 * El BFF debe estar en marcha (pnpm --filter @platzifc/bff dev).
 */
import { parseArgs } from 'node:util';
import { FixtureSportsProvider } from '../src/sports-provider/fixture-sports-provider';
import type { FixturePayload, ProviderEvent } from '../src/sports-provider/sports-provider';
import { SIGNATURE_HEADER, sign } from '../src/ingestion/signature';
import { loadDotEnv } from './env';

loadDotEnv();
const { values } = parseArgs({
  // pnpm 12 reenvía el separador `--` tal cual: se descarta.
  args: process.argv.slice(2).filter((a) => a !== '--'),
  options: { only: { type: 'string' }, version: { type: 'string', default: '1' }, 'drop-last-goal': { type: 'boolean', default: false } },
});
const bffUrl = process.env.BFF_URL ?? `http://localhost:${process.env.PORT ?? 4000}`;
const secret = process.env.WEBHOOK_SECRET;
if (!secret) throw new Error('WEBHOOK_SECRET is required');

const GOALS = new Set(['goal', 'penalty', 'owngoal']);

function correction(event: ProviderEvent, version: string, dropLastGoal: boolean): ProviderEvent {
  const f = structuredClone(event.payload as FixturePayload);
  if (dropLastGoal) {
    const idx = f.events.findLastIndex((e) => GOALS.has(e.type));
    if (idx === -1) throw new Error(`${f.id} no tiene goles que quitar`);
    const [goal] = f.events.splice(idx, 1);
    if (f.scores) f.scores[goal!.team_id === f.home_team_id ? 'home' : 'away'] -= 1;
  }
  return { ...event, externalId: event.externalId.replace(/:v\d+$/, `:v${version}`), payload: f };
}

async function send(event: ProviderEvent): Promise<string> {
  const body = JSON.stringify(event);
  const res = await fetch(`${bffUrl}/webhooks/sports`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', [SIGNATURE_HEADER]: sign(secret!, body) },
    body,
  });
  if (!res.ok) return `http_${res.status}`;
  return ((await res.json()) as { result: string }).result;
}

async function main(): Promise<void> {
  const counts: Record<string, number> = {};
  let n = 0;
  for await (const event of new FixtureSportsProvider().events()) {
    if (values.only) {
      if (event.type !== 'match.finished' || !event.externalId.includes(`:${values.only}:`)) continue;
      event.payload = correction(event, values.version!, values['drop-last-goal']!).payload;
      event.externalId = correction(event, values.version!, false).externalId;
    }
    const result = await send(event);
    counts[result] = (counts[result] ?? 0) + 1;
    if (result !== 'processed' && result !== 'skipped') console.error(`${event.externalId} → ${result}`);
    if (++n % 100 === 0) console.log(`${n} eventos…`);
  }
  console.log('Resultado:', counts);
  if (Object.keys(counts).some((k) => k !== 'processed' && k !== 'skipped')) process.exitCode = 1;
}

void main();
