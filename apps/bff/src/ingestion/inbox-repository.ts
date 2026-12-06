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
   * Reserva el evento para procesarlo, de forma atómica: solo si está `pending` o `failed` y le quedan intentos.
   * Pasa a `processing` e incrementa attempts. Devuelve false si otra entrega lo tiene o ya terminó.
   */
  claim(id: string, maxAttempts: number): Promise<boolean>;
  markProcessed(id: string): Promise<void>;
  markFailed(id: string, error: string): Promise<void>;
}

export const INBOX_REPOSITORY = Symbol('INBOX_REPOSITORY');
