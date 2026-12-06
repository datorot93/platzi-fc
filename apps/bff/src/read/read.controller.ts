import { BadRequestException, Controller, Get, Inject, NotFoundException, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { HomeSummary, MatchDetail, MatchSummary, PlayerDetail, SquadResponse, StandingsResponse } from '@platzifc/types';
import { SPORTS_READER, type SportsReader } from './sports-reader';

const found = <T>(value: T | null): T => {
  if (value === null) throw new NotFoundException();
  return value;
};

/** API de lectura para el front (plan-cc 1.1: el BFF es la única puerta a los datos). */
@ApiTags('v1')
@Controller('v1')
export class ReadController {
  constructor(@Inject(SPORTS_READER) private readonly reader: SportsReader) {}

  @Get('teams/own/squad')
  async squad(): Promise<SquadResponse> {
    return found(await this.reader.getSquad());
  }

  @Get('players/:slug')
  async player(@Param('slug') slug: string): Promise<PlayerDetail> {
    return found(await this.reader.getPlayer(slug));
  }

  @Get('matches')
  async matches(@Query('status') status: string): Promise<MatchSummary[]> {
    if (status !== 'scheduled' && status !== 'finished') throw new BadRequestException('status must be scheduled or finished');
    return this.reader.listOwnMatches(status);
  }

  @Get('matches/:season/:slug')
  async match(@Param('season') season: string, @Param('slug') slug: string): Promise<MatchDetail> {
    return found(await this.reader.getMatch(season, slug));
  }

  @Get('competitions/:slug/standings')
  async standings(@Param('slug') slug: string): Promise<StandingsResponse> {
    return found(await this.reader.getStandings(slug));
  }

  @Get('home/summary')
  home(): Promise<HomeSummary> {
    return this.reader.getHomeSummary();
  }
}
