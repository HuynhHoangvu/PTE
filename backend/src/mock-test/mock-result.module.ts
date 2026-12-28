import { Module } from '@nestjs/common';
import { MockResultService } from './mock-result.service';

@Module({ providers: [MockResultService], exports: [MockResultService] })
export class MockResultModule {}
