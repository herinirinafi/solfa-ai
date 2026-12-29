import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

@Processor('audio-analysis')
export class AnalysisProcessor extends WorkerHost {
  constructor(private readonly prisma: PrismaService) { super(); }

  async process(job: Job<{ analysisJobId: string; projectId: string }>) {
    await this.prisma.analysisJob.update({ where: { id: job.data.analysisJobId }, data: { status: 'PROCESSING', progress: 10, startedAt: new Date() } });
    // Le worker sera remplacé par l’appel FastAPI. Cette sortie déterministe permet
    // de valider dès maintenant le flux UI et le contrat de persistance.
    await job.updateProgress(70);
    await this.prisma.analysisJob.update({ where: { id: job.data.analysisJobId }, data: { progress: 70 } });
    await this.prisma.project.update({ where: { id: job.data.projectId }, data: { status: 'REVIEW_REQUIRED', tonic: 'Do', keySignature: 'majeur', tempoBpm: 92, timeSignature: '4/4' } });
    await this.prisma.analysisJob.update({ where: { id: job.data.analysisJobId }, data: { status: 'COMPLETED', progress: 100, completedAt: new Date() } });
    return { status: 'REVIEW_REQUIRED' };
  }
}
