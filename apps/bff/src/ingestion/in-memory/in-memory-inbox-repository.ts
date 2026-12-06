import type { InboxRecord, InboxRepository } from '../inbox-repository';

interface StoredRecord extends InboxRecord {
  externalId: string;
  error: string | null;
}

/** ops.webhook_inbox en memoria, para tests sin base de datos. */
export class InMemoryInboxRepository implements InboxRepository {
  private readonly byKey = new Map<string, StoredRecord>();
  private readonly byId = new Map<string, StoredRecord>();

  async findOrCreate(source: 'sports', externalId: string): Promise<InboxRecord> {
    const key = `${source}:${externalId}`;
    let record = this.byKey.get(key);
    if (!record) {
      record = { id: String(this.byId.size + 1), externalId, status: 'pending', attempts: 0, error: null };
      this.byKey.set(key, record);
      this.byId.set(record.id, record);
    }
    return { id: record.id, status: record.status, attempts: record.attempts };
  }

  async claim(id: string, maxAttempts: number): Promise<boolean> {
    const r = this.byId.get(id)!;
    if ((r.status !== 'pending' && r.status !== 'failed') || r.attempts >= maxAttempts) return false;
    r.status = 'processing';
    r.attempts += 1;
    return true;
  }

  async markProcessed(id: string): Promise<void> {
    const r = this.byId.get(id)!;
    r.status = 'processed';
    r.error = null;
  }

  async markFailed(id: string, error: string): Promise<void> {
    const r = this.byId.get(id)!;
    r.status = 'failed';
    r.error = error;
  }

  /** Solo para tests. */
  get(externalId: string): StoredRecord | undefined {
    return this.byKey.get(`sports:${externalId}`);
  }
}
