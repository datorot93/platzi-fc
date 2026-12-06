import { createHmac, timingSafeEqual } from 'node:crypto';

/** Cabecera con la firma: hex(HMAC-SHA256(secreto, cuerpo crudo)). */
export const SIGNATURE_HEADER = 'x-platzifc-signature';

export function sign(secret: string, rawBody: string | Buffer): string {
  return createHmac('sha256', secret).update(rawBody).digest('hex');
}

export function verify(secret: string, rawBody: string | Buffer, signature: string | undefined): boolean {
  if (!signature) return false;
  const expected = Buffer.from(sign(secret, rawBody), 'hex');
  const given = Buffer.from(signature, 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}
