import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { AnalysisController } from './analysis.controller';
import { AnalysisProcessor } from './analysis.processor';
import { AnalysisService } from './analysis.service';

@Module({ imports: [ConfigModule, BullModule.registerQueue({ name: 'audio-analysis' })], controllers: [AnalysisController], providers: [AnalysisService, AnalysisProcessor] })
export class AnalysisModule {}
