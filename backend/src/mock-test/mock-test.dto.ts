import { IsInt, IsObject, IsOptional, Min } from 'class-validator';

export class MockProgressDto {
  /** { questionId: answer }. Speaking answers are { attemptId }. */
  @IsOptional() @IsObject()
  answers?: Record<string, any>;

  @IsOptional() @IsInt() @Min(0)
  currentQuestionIndex?: number;

  @IsOptional() @IsInt() @Min(0)
  timeRemainingSeconds?: number;
}
