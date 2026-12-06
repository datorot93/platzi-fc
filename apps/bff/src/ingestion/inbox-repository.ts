export type InboxStatus = 'pending' | 'processing' | 'processed' | 'failed';

export interface InboxRecord {
  id: string;
  status: InboxStatus;
  attempts: number;
}

/** Persistencia de ops.webhook_inbox. Único (source, external_id). */
export interface InboxRepository {
  findOrCreate(source: 'sports', externalId: string, eventType: string, payload: unknown): Promise<InboxRecord>;
  /** Marca el intento en curso; devuelve attempts ya incrementado. */
  markProcessing(id: string): Promise<number>;
  markProcessed(id: string): Promise<void>;
  markFailed(id: string, error: string): Promise<void>;
}

export const INBOX_REPOSITORY = Symbol('INBOX_REPOSITORY');
