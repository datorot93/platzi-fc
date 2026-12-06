import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { ProviderEvent } from '../sports-provider/sports-provider';
import type { InboxService, IngestResult } from './inbox.service';
import { sign } from './signature';
import { WebhookController } from './webhook.controller';

const SECRET = 'test-secret';

function controller(result: IngestResult = 'processed') {
  const received: ProviderEvent[] = [];
  const inbox = { ingest: async (e: ProviderEvent) => (received.push(e), result) } as unknown as InboxService;
  return { received, ctrl: new WebhookController(inbox, SECRET) };
}

const request = (body: unknown) => {
  const raw = Buffer.from(JSON.stringify(body));
  return { rawBody: raw, body };
};

describe('WebhookController', () => {
  const event = { externalId: 'team.upserted:team-01:v1', type: 'team.upserted', payload: { team: {} } };

  it('rechaza una petición sin firma', async () => {
    const { ctrl } = controller();
    await expect(ctrl.receive(request(event), undefined)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('procesa un evento con firma válida', async () => {
    const { ctrl, received } = controller();
    const req = request(event);
    await expect(ctrl.receive(req, sign(SECRET, req.rawBody))).resolves.toEqual({ result: 'processed' });
    expect(received[0]?.externalId).toBe(event.externalId);
  });

  it('responde 409 si otra entrega está procesando el evento, para que el emisor reintente', async () => {
    const { ctrl } = controller('in_progress');
    const req = request(event);
    await expect(ctrl.receive(req, sign(SECRET, req.rawBody))).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza un cuerpo sin externalId', async () => {
    const { ctrl } = controller();
    const req = request({ type: 'team.upserted', payload: {} });
    await expect(ctrl.receive(req, sign(SECRET, req.rawBody))).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rechaza un tipo de evento desconocido', async () => {
    const { ctrl } = controller();
    const req = request({ ...event, type: 'foo.bar' });
    await expect(ctrl.receive(req, sign(SECRET, req.rawBody))).rejects.toBeInstanceOf(BadRequestException);
  });
});
