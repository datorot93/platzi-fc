import type { ProviderEventType } from '../sports-provider/sports-provider';

export const ALL_TAGS = ['standings', 'matches', 'squad', 'players', 'home'] as const;

/** Tags de caché de Next.js afectados por cada tipo de evento. */
export function tagsFor(type: ProviderEventType): string[] {
  switch (type) {
    case 'match.upserted':
      return ['matches', 'home'];
    case 'match.finished':
      // Los goles y tarjetas de la ficha de cada jugador salen de los eventos del partido.
      return ['matches', 'home', 'standings', 'players'];
    case 'player.upserted':
    case 'squad.upserted':
    case 'staff.upserted':
    case 'injury.upserted':
      return ['squad', 'players'];
    case 'team.upserted':
    case 'competition.upserted':
      return [...ALL_TAGS];
  }
}

export interface Revalidator {
  revalidate(tags: string[]): Promise<void>;
}

export const REVALIDATOR = Symbol('REVALIDATOR');

/** Avisa a Next.js (POST /api/revalidate). Sin WEB_URL no hace nada; nunca lanza. */
export class HttpRevalidator implements Revalidator {
  constructor(
    private readonly webUrl: string | undefined,
    private readonly secret: string | undefined,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async revalidate(tags: string[]): Promise<void> {
    if (!this.webUrl || !this.secret) return;
    try {
      await this.fetchFn(`${this.webUrl}/api/revalidate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-revalidate-secret': this.secret },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      // La revalidación es best effort: la caché caduca igualmente por tiempo.
    }
  }
}
