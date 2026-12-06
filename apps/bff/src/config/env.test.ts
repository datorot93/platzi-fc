import { describe, expect, it } from 'vitest';
import { loadEnv } from './env';

describe('loadEnv', () => {
  it('usa el puerto 4000 por defecto', () => {
    expect(loadEnv({ WEBHOOK_SECRET: 's' }).port).toBe(4000);
  });

  it('exige WEBHOOK_SECRET', () => {
    expect(() => loadEnv({})).toThrow('WEBHOOK_SECRET is required');
  });

  it('lee PORT', () => {
    expect(loadEnv({ WEBHOOK_SECRET: 's', PORT: '4100' }).port).toBe(4100);
  });
});
