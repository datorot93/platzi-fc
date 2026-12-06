import { PROCESSING_LEASE_MS, type InboxRecord, type InboxRepository } from '../inbox-repository';

interface StoredRecord extends InboxRecord {
  externalId: string;
  error: string | null;
  updatedAt: number;
}

/** ops.webhook_inbox en memoria, para tests sin base de datos. */
export class InMemoryInboxRepository implements InboxRepository {
  private readonly byKey = new Map<string, StoredRecord>();
  private readonly byId = new Map<string, StoredRecord>();

  async findOrCreate(source: 'sports', externalId: string): Promise<InboxRecord> {
    const key = `${source}:${externalId}`;
    let record = this.byKey.get(key);
    if (!record) {
      record = { id: String(this.byId.size + 1), externalId, status: 'pending', attempts: 0, error: null, updatedAt: Date.now() };
      this.byKey.set(key, record);
      this.byId.set(record.id, record);
    }
    return { id: record.id, status: record.status, attempts: record.attempts };
  }

  async claim(id: string, maxAttempts: number): Promise<boolean> {
    const r = this.byId.get(id)!;
    const abandoned = r.status === 'processing' && Date.now() - r.updatedAt > PROCESSING_LEASE_MS;
    if ((r.status !== 'pending' && r.status !== 'failed' && !abandoned) || r.attempts >= maxAttempts) return false;
    r.status = 'processing';
    r.attempts += 1;
    r.updatedAt = Date.now();
    return true;
  }

  async markProcessed(id: string): Promise<void> {
    const r = this.byId.get(id)!;
    r.status = 'processed';
    r.error = null;
    r.updatedAt = Date.now();
  }

  async markFailed(id: string, error: string): Promise<void> {
    const r = this.byId.get(id)!;
    r.status = 'failed';
    r.error = error;
    r.updatedAt = Date.now();
  }

  /** Solo para tests. */
  get(externalId: string): StoredRecord | undefined {
    return this.byKey.get(`sports:${externalId}`);
  }
}
