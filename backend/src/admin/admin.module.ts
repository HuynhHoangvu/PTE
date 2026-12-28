import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attempt } from '../attempts/attempt.entity';
import { AttemptsModule } from '../attempts/attempts.module';
import { AuditLog } from '../audit/audit-log.entity';
import { AuditService } from '../audit/audit.service';
import { CreditLedger } from '../credits/credit-ledger.entity';
import { CreditsModule } from '../credits/credits.module';
import { MockResultModule } from '../mock-test/mock-result.module';
import { MockTest, MockTestAttempt } from '../mock-test/mock-test.entity';
import { CreditPack } from '../payments/credit-pack.entity';
import { Payment } from '../payments/payment.entity';
import { PaymentsModule } from '../payments/payments.module';
import { Question } from '../questions/question.entity';
import { User } from '../users/user.entity';
import { UsersModule } from '../users/users.module';
import {
  AdminAuditController, AdminBillingController, AdminDashboardController, AdminMockTestsController, AdminQuestionsController, AdminReviewsController, AdminUsersController,
} from './admin.controllers';
import { AdminBillingService } from './billing.service';
import { AdminContentService } from './content.service';
import { AdminDashboardService } from './dashboard.service';
import { AdminReviewsService } from './reviews.service';
import { ScoreReview } from './score-review.entity';
import { AdminUsersService } from './users.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Question, Attempt, MockTest, MockTestAttempt, ScoreReview, AuditLog, Payment, CreditPack, CreditLedger]),
    AttemptsModule, CreditsModule, MockResultModule, PaymentsModule, UsersModule,
  ],
  controllers: [
    AdminDashboardController, AdminQuestionsController, AdminMockTestsController, AdminReviewsController, AdminUsersController, AdminBillingController, AdminAuditController,
  ],
  providers: [AdminDashboardService, AdminContentService, AdminReviewsService, AdminUsersService, AdminBillingService, AuditService],
})
export class AdminModule {}
