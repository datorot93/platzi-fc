import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { IngestionModule } from './ingestion/ingestion.module';
import { PrismaModule } from './prisma/prisma.module';
import { ReadModule } from './read/read.module';

@Module({ imports: [PrismaModule, IngestionModule, ReadModule], controllers: [HealthController] })
export class AppModule {}
