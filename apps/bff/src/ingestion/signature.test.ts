import { describe, expect, it } from 'vitest';
import { sign, verify } from './signature';

describe('firma HMAC del webhook', () => {
  const body = '{"externalId":"a"}';

  it('acepta una firma correcta', () => {
    expect(verify('s', body, sign('s', body))).toBe(true);
  });

  it('rechaza otro cuerpo', () => {
    expect(verify('s', '{"externalId":"b"}', sign('s', body))).toBe(false);
  });

  it('rechaza la ausencia de firma', () => {
    expect(verify('s', body, undefined)).toBe(false);
  });

  it('rechaza una firma de otra longitud sin lanzar', () => {
    expect(verify('s', body, 'abc')).toBe(false);
  });
});
