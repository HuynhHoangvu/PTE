import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttemptsModule } from '../attempts/attempts.module';
import { Question } from '../questions/question.entity';
import { UsersModule } from '../users/users.module';
import { MockResultModule } from './mock-result.module';
import { MockTestController } from './mock-test.controller';
import { MockTest, MockTestAttempt } from './mock-test.entity';
import { MockTestService } from './mock-test.service';

@Module({
  imports: [TypeOrmModule.forFeature([MockTest, MockTestAttempt, Question]), AttemptsModule, MockResultModule, UsersModule],
  controllers: [MockTestController],
  providers: [MockTestService],
})
export class MockTestModule {}
