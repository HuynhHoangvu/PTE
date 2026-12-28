import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { QuestionsModule } from './questions/questions.module';
import { AttemptsModule } from './attempts/attempts.module';
import { MockTestModule } from './mock-test/mock-test.module';
import { AiScoringModule } from './ai-scoring/ai-scoring.module';
import { StorageModule } from './common/storage/storage.module';
import { AdminModule } from './admin/admin.module';
import { PaymentsModule } from './payments/payments.module';
import { DictionaryModule } from './dictionary/dictionary.module';
import { databaseOptions } from './database/typeorm.options';
import { AutoSeedService } from './database/auto-seed.service';
import { User } from './users/user.entity';

import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AntiScrapingGuard } from './common/guards/anti-scraping.guard';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute window
        limit: 80,  // max 80 requests per minute per IP
      },
    ]),
    TypeOrmModule.forRootAsync({ useFactory: () => ({ ...databaseOptions(), retryAttempts: 20, retryDelay: 3000 }) }),
    TypeOrmModule.forFeature([User]),
    StorageModule,
    AuthModule,
    UsersModule,
    QuestionsModule,
    AttemptsModule,
    MockTestModule,
    AiScoringModule,
    AdminModule,
    PaymentsModule,
    DictionaryModule,
  ],
  controllers: [AppController],
  providers: [
    AutoSeedService,
    {
      provide: APP_GUARD,
      useClass: AntiScrapingGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
