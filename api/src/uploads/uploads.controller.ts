import { BadRequestException, Body, Controller, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { ProjectsService } from '../projects/projects.service';
import { CurrentUserId } from '../common/current-user.decorator';

const allowedExtensions = new Set(['.wav', '.mp3', '.m4a']);
const allowedMimeTypes = new Set(['audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp4', 'audio/x-m4a']);
const storageDir = process.env.STORAGE_DIR ?? join(process.cwd(), 'storage', 'audio');
mkdirSync(storageDir, { recursive: true });

@Controller('projects/:id/audio')
export class UploadsController {
  constructor(private readonly projects: ProjectsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({ destination: storageDir, filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(file.originalname).toLowerCase()}`) }),
    limits: { fileSize: Number(process.env.MAX_AUDIO_BYTES ?? 52428800) },
    fileFilter: (_req, file, cb) => {
      const extension = extname(file.originalname).toLowerCase();
      cb(null, allowedExtensions.has(extension) && allowedMimeTypes.has(file.mimetype));
    },
  }))
  upload(@CurrentUserId() userId: string | undefined, @Param('id') id: string, @UploadedFile() file: Express.Multer.File, @Body('durationMs') durationMs?: string) {
    if (!file) throw new BadRequestException('Fichier audio invalide. Formats acceptés : WAV, MP3, M4A.');
    const duration = durationMs ? Number(durationMs) : undefined;
    if (duration !== undefined && (!Number.isFinite(duration) || duration > 180000)) throw new BadRequestException('La durée maximale est de 3 minutes.');
    return this.projects.attachAudio(userId!, id, file, duration);
  }
}
