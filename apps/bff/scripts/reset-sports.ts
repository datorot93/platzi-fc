/**
 * Vacía los datos deportivos y la bandeja de eventos del proveedor para volver a ingerir desde cero.
 *   pnpm --filter @platzifc/bff ingest:reset -- --yes
 */
import { Client } from 'pg';
import { loadDotEnv } from './env';

loadDotEnv();
if (!process.argv.includes('--yes')) {
  console.error('Esto borra todo sports.* y los eventos "sports" de ops.webhook_inbox. Repite con --yes para confirmar.');
  process.exit(1);
}

/** Hijas antes que padres. */
const SPORTS_TABLES = [
  'shots', 'player_match_stats', 'match_events', 'lineups', 'match_team_stats', 'standings', 'injuries', 'staff',
  'squad_memberships', 'matches', 'players', 'seasons', 'competitions', 'teams', 'venues',
];

async function main(): Promise<void> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('begin');
    // delete ordenados y sin cascade: un truncate ... cascade seguiría las FK hasta fans.* (p. ej. profiles.favorite_player_id).
    // Si algún dato de aficionado referencia a un jugador, el delete falla y no se borra nada.
    for (const table of SPORTS_TABLES) await client.query(`delete from sports.${table}`);
    await client.query("delete from ops.webhook_inbox where source = 'sports'");
    await client.query('commit');
    console.log('sports.* y la bandeja del proveedor deportivo están vacíos.');
  } finally {
    await client.end();
  }
}

void main();
