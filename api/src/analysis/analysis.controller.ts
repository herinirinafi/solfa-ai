import { Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUserId } from '../common/current-user.decorator';
import { AnalysisService } from './analysis.service';

@Controller('projects/:projectId/analysis')
export class AnalysisController {
  constructor(private readonly analysis: AnalysisService) {}

  @Post()
  enqueue(@CurrentUserId() userId: string | undefined, @Param('projectId') projectId: string) { return this.analysis.enqueue(userId!, projectId); }

  @Get()
  latest(@CurrentUserId() userId: string | undefined, @Param('projectId') projectId: string) { return this.analysis.latest(userId!, projectId); }
}
