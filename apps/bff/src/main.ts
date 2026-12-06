import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { loadEnv } from './config/env';

async function bootstrap(): Promise<void> {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const env = loadEnv();
  // rawBody: la firma HMAC del webhook se calcula sobre el cuerpo tal cual llega.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  // Un match.finished con eventos y alineaciones supera el límite por defecto de 100 kB.
  app.useBodyParser('json', { limit: '2mb' });
  const doc = new DocumentBuilder().setTitle('Platzi FC BFF').setVersion('1').build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, doc));
  await app.listen(env.port);
}

void bootstrap();
