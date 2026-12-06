import { Module } from '@nestjs/common';
import { PrismaSportsReader } from './prisma-sports-reader';
import { ReadController } from './read.controller';
import { SPORTS_READER } from './sports-reader';

@Module({ controllers: [ReadController], providers: [{ provide: SPORTS_READER, useClass: PrismaSportsReader }] })
export class ReadModule {}
