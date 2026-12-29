import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateMusicSettingsDto } from './dto/update-music-settings.dto';

const DEV_USER_ID = process.env.DEV_USER_ID ?? '00000000-0000-0000-0000-000000000001';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureUser(userId = DEV_USER_ID, displayName = 'Heri Nirina') {
    return this.prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: { id: userId, email: `${userId}@local.solfa.ai`, displayName },
    });
  }

  async list(userId: string) {
    await this.ensureUser(userId);
    return this.prisma.project.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' }, take: 50 });
  }

  async create(userId: string, dto: CreateProjectDto) {
    await this.ensureUser(userId, dto.displayName);
    return this.prisma.project.create({ data: { userId, title: dto.title, status: 'DRAFT' } });
  }

  async get(userId: string, id: string) {
    const project = await this.prisma.project.findFirst({ where: { id, userId }, include: { analysisJobs: { orderBy: { createdAt: 'desc' }, take: 1 }, events: { orderBy: [{ measure: 'asc' }, { beat: 'asc' }] }, lyrics: { orderBy: { position: 'asc' } } } });
    if (!project) throw new NotFoundException('Projet introuvable');
    return project;
  }

  async updateMusicSettings(userId: string, id: string, dto: UpdateMusicSettingsDto) {
    await this.get(userId, id);
    return this.prisma.project.update({ where: { id }, data: { ...dto, status: 'EDITING' } });
  }

  async attachAudio(userId: string, id: string, file: Express.Multer.File, durationMs?: number) {
    await this.get(userId, id);
    return this.prisma.project.update({ where: { id }, data: { sourceAudioUrl: file.path, sourceFileName: file.originalname, sourceMimeType: file.mimetype, sourceDurationMs: durationMs, status: 'AUDIO_READY' } });
  }
}
