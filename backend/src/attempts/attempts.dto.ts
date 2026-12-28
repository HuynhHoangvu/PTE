import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class SubmitSpeakingDto {
  @IsUUID()
  questionId: string;

  /** Links the recording to a running mock test. */
  @IsOptional() @IsUUID()
  mockAttemptId?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(3600)
  duration?: number;

  /** Used by the mobile WebView, which cannot always send a file part. */
  @IsOptional() @IsString()
  audioBase64?: string;
}

export class SubmitTextDto {
  @IsUUID()
  questionId: string;

  @IsOptional() @IsString() @MaxLength(10_000)
  textAnswer?: string;

  /** Shape depends on the task: label, list of labels or words, or { blank: word }. */
  @IsOptional()
  selectedAnswers?: any;

  @IsOptional() @IsInt() @Min(0) @Max(36_000)
  duration?: number;
}
