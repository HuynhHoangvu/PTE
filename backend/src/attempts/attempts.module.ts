import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { AttemptsController } from './attempts.controller';
import { AttemptsService } from './attempts.service';
import { Attempt } from './attempt.entity';
import { Question } from '../questions/question.entity';
import { CreditsModule } from '../credits/credits.module';
import { MockResultModule } from '../mock-test/mock-result.module';
import { AiScoringModule } from '../ai-scoring/ai-scoring.module';
import { UsersModule } from '../users/users.module';
import { memoryStorage } from 'multer';

@Module({
  imports: [
    TypeOrmModule.forFeature([Attempt, Question]),
    AiScoringModule,
    UsersModule,
    CreditsModule,
    MockResultModule,
    MulterModule.register({
      storage: memoryStorage(),
      limits: { fileSize: 20 * 1024 * 1024, fieldSize: 28 * 1024 * 1024 }, // the same recording may also arrive as base64
    }),
  ],
  controllers: [AttemptsController],
  providers: [AttemptsService],
  exports: [AttemptsService],
})
export class AttemptsModule {}
