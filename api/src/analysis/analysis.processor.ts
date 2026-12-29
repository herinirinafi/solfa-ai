import { Processor, WorkerHost } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';

type AiEvent = {
  measure: number;
  beat: number;
  solfa: string;
  midi_note: number;
  duration_beats: number;
  confidence: number;
};

type AiAnalysis = {
  tonic: string;
  key_signature: string;
  tempo_bpm: number;
  time_signature: string;
  events: AiEvent[];
};

@Processor('audio-analysis')
export class AnalysisProcessor extends WorkerHost {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService) { super(); }

  async process(job: Job<{ analysisJobId: string; projectId: string }>) {
    const jobId = job.data.analysisJobId;
    try {
      await this.prisma.analysisJob.update({ where: { id: jobId }, data: { status: 'PROCESSING', progress: 10, startedAt: new Date(), errorCode: null } });
      const project = await this.prisma.project.findUnique({ where: { id: job.data.projectId } });
      if (!project?.sourceAudioUrl) throw new Error('AUDIO_NOT_FOUND');

      const audioPath = resolve(project.sourceAudioUrl);
      const audio = await readFile(audioPath);
      const form = new FormData();
      form.append('file', new Blob([audio], { type: project.sourceMimeType ?? 'audio/wav' }), basename(audioPath));
      await this.setProgress(job, jobId, 25);

      const aiUrl = this.config.get<string>('AI_SERVICE_URL', 'http://127.0.0.1:8000').replace(/\/$/, '');
      const response = await fetch(`${aiUrl}/v1/analyze`, { method: 'POST', body: form, signal: AbortSignal.timeout(180_000) });
      if (!response.ok) throw new Error(`AI_SERVICE_${response.status}`);
      const analysis = await response.json() as AiAnalysis;

      await this.setProgress(job, jobId, 80);
      await this.prisma.$transaction([
        this.prisma.detectedEvent.deleteMany({ where: { projectId: project.id } }),
        this.prisma.detectedEvent.createMany({ data: analysis.events.map((event) => ({
          projectId: project.id,
          measure: event.measure,
          beat: event.beat,
          midiNote: event.midi_note,
          solfaDegree: event.solfa,
          durationBeats: event.duration_beats,
          confidence: event.confidence,
        })) }),
        this.prisma.project.update({ where: { id: project.id }, data: { status: 'REVIEW_REQUIRED', tonic: analysis.tonic, keySignature: analysis.key_signature, tempoBpm: analysis.tempo_bpm, timeSignature: analysis.time_signature } }),
        this.prisma.analysisJob.update({ where: { id: jobId }, data: { status: 'COMPLETED', progress: 100, completedAt: new Date() } }),
      ]);
      return { status: 'REVIEW_REQUIRED', eventCount: analysis.events.length };
    } catch (error) {
      const errorCode = error instanceof Error ? error.message.slice(0, 120) : 'ANALYSIS_FAILED';
      await this.prisma.analysisJob.update({ where: { id: jobId }, data: { status: 'FAILED', progress: 100, errorCode, completedAt: new Date() } });
      await this.prisma.project.update({ where: { id: job.data.projectId }, data: { status: 'ERROR' } });
      throw error;
    }
  }

  private async setProgress(job: Job, jobId: string, progress: number) {
    await job.updateProgress(progress);
    await this.prisma.analysisJob.update({ where: { id: jobId }, data: { progress } });
  }
}
