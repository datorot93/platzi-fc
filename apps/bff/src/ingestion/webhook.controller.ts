import { BadRequestException, ConflictException, Controller, Headers, HttpCode, Inject, Post, Req, UnauthorizedException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { PROVIDER_EVENT_TYPES, type ProviderEvent } from '../sports-provider/sports-provider';
import { InboxService, type IngestResult } from './inbox.service';
import { SIGNATURE_HEADER, verify } from './signature';

export const WEBHOOK_SECRET = Symbol('WEBHOOK_SECRET');

function parseEvent(body: unknown): ProviderEvent {
  const b = body as Partial<ProviderEvent> | null;
  if (!b || typeof b !== 'object' || typeof b.externalId !== 'string' || !b.externalId) {
    throw new BadRequestException('externalId is required');
  }
  if (!PROVIDER_EVENT_TYPES.includes(b.type as ProviderEvent['type'])) throw new BadRequestException('unsupported type');
  if (typeof b.payload !== 'object' || b.payload === null) throw new BadRequestException('payload is required');
  return { externalId: b.externalId, type: b.type as ProviderEvent['type'], payload: b.payload };
}

/** Webhook del proveedor deportivo (plan-cc A.5.1): valida la firma y pasa el evento a la bandeja. */
@ApiExcludeController()
@Controller('webhooks')
export class WebhookController {
  constructor(
    @Inject(InboxService) private readonly inbox: InboxService,
    @Inject(WEBHOOK_SECRET) private readonly secret: string,
  ) {}

  @Post('sports')
  @HttpCode(202)
  async receive(
    @Req() req: { rawBody?: Buffer; body: unknown },
    @Headers(SIGNATURE_HEADER) signature: string | undefined,
  ): Promise<{ result: IngestResult }> {
    if (!req.rawBody || !verify(this.secret, req.rawBody, signature)) throw new UnauthorizedException('invalid signature');
    const event = parseEvent(req.body);
    const result = await this.inbox.ingest(event);
    // 409: otra entrega lo está procesando. Un 2xx haría que el proveedor dejara de reintentar
    // y el evento se quedaría sin aplicar si esa entrega se cayó.
    if (result === 'in_progress') throw new ConflictException({ result });
    return { result };
  }
}
