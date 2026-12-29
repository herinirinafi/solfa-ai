import { Body, Controller, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { CurrentUserId } from '../common/current-user.decorator';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateMusicSettingsDto } from './dto/update-music-settings.dto';
import { ProjectsService } from './projects.service';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  list(@CurrentUserId() userId?: string) { return this.projects.list(userId!); }

  @Post()
  create(@CurrentUserId() userId: string | undefined, @Body() dto: CreateProjectDto) { return this.projects.create(userId!, dto); }

  @Get(':id')
  get(@CurrentUserId() userId: string | undefined, @Param('id') id: string) { return this.projects.get(userId!, id); }

  @Patch(':id/music-settings')
  updateMusicSettings(@CurrentUserId() userId: string | undefined, @Param('id') id: string, @Body() dto: UpdateMusicSettingsDto) { return this.projects.updateMusicSettings(userId!, id, dto); }
}
