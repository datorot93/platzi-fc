export type InboxStatus = 'pending' | 'processing' | 'processed' | 'failed';

export interface InboxRecord {
  id: string;
  status: InboxStatus;
  attempts: number;
}

/** Persistencia de ops.webhook_inbox. Único (source, external_id). */
export interface InboxRepository {
  findOrCreate(source: 'sports', externalId: string, eventType: string, payload: unknown): Promise<InboxRecord>;
  /**
   * Reserva el evento para procesarlo, de forma atómica: solo si está `pending` o `failed` y le quedan intentos,
   * o si lleva en `processing` más de PROCESSING_LEASE_MS (el proceso que lo tenía se cayó).
   * Pasa a `processing` e incrementa attempts. Devuelve false si otra entrega lo tiene o ya terminó.
   */
  claim(id: string, maxAttempts: number): Promise<boolean>;
  markProcessed(id: string): Promise<void>;
  markFailed(id: string, error: string): Promise<void>;
}

/** Tiempo tras el que una reserva en `processing` se da por abandonada. Muy por encima de una ingesta normal. */
export const PROCESSING_LEASE_MS = 5 * 60_000;

export const INBOX_REPOSITORY = Symbol('INBOX_REPOSITORY');
