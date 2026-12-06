import { describe, expect, it } from 'vitest';
import { formatKickoff } from './format';

describe('formatKickoff', () => {
  it('usa la hora de Madrid', () => {
    const es = formatKickoff('2026-10-03T22:30:00Z', 'es');
    expect(es).toContain('4');
    expect(es).toContain('00:30');
  });

  it('formatea en inglés', () => {
    expect(formatKickoff('2026-12-12T17:30:00Z', 'en')).toMatch(/Dec/);
  });
});
