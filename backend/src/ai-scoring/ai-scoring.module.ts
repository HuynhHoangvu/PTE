import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Question } from '../questions/question.entity';
import { AiScoringService } from './ai-scoring.service';
import { GeminiService } from './gemini.service';
import { SourceMaterialService } from './source-material.service';
import { SpeechService } from './speech.service';

@Module({
  imports: [TypeOrmModule.forFeature([Question])],
  providers: [AiScoringService, GeminiService, SpeechService, SourceMaterialService],
  exports: [AiScoringService],
})
export class AiScoringModule {}
