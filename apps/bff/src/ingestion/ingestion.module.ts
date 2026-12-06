import { Module } from '@nestjs/common';
import { loadEnv } from '../config/env';
import { InboxService } from './inbox.service';
import { INBOX_REPOSITORY } from './inbox-repository';
import { PrismaInboxRepository } from './prisma/prisma-inbox-repository';
import { PrismaSportsWriter } from './prisma/prisma-sports-writer';
import { HttpRevalidator, REVALIDATOR } from './revalidation';
import { SPORTS_WRITER } from './sports-writer';
import { WEBHOOK_SECRET, WebhookController } from './webhook.controller';

@Module({
  controllers: [WebhookController],
  providers: [
    InboxService,
    { provide: SPORTS_WRITER, useClass: PrismaSportsWriter },
    { provide: INBOX_REPOSITORY, useClass: PrismaInboxRepository },
    {
      provide: REVALIDATOR,
      useFactory: () => {
        const env = loadEnv();
        return new HttpRevalidator(env.webUrl, env.revalidateSecret);
      },
    },
    { provide: WEBHOOK_SECRET, useFactory: () => loadEnv().webhookSecret },
  ],
})
export class IngestionModule {}
