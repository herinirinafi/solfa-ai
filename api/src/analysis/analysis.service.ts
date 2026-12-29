import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalysisService {
  constructor(private readonly prisma: PrismaService, @InjectQueue('audio-analysis') private readonly queue: Queue) {}

  async enqueue(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({ where: { id: projectId, userId } });
    if (!project) throw new NotFoundException('Projet introuvable');
    if (!project.sourceAudioUrl) throw new NotFoundException('Ajoutez un fichier audio avant de lancer l’analyse');
    const job = await this.prisma.analysisJob.create({ data: { projectId, status: 'QUEUED', progress: 0 } });
    await this.prisma.project.update({ where: { id: projectId }, data: { status: 'ANALYZING' } });
    await this.queue.add('analyze-audio', { analysisJobId: job.id, projectId }, { jobId: job.id, removeOnComplete: 50, removeOnFail: 50 });
    return job;
  }

  async latest(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({ where: { id: projectId, userId }, select: { id: true } });
    if (!project) throw new NotFoundException('Projet introuvable');
    return this.prisma.analysisJob.findFirst({ where: { projectId }, orderBy: { createdAt: 'desc' } });
  }
}
