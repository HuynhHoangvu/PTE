import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsEmail, IsEnum, IsIn, IsInt, IsObject, IsOptional, IsString, IsUUID, Length, Matches, Max,
  MaxLength, Min, NotEquals, ValidateNested,
} from 'class-validator';
import { PaymentStatus } from '../payments/payment.entity';
import { QuestionLevel, QuestionSkill, QuestionType } from '../questions/question.entity';
import { UserPlan, UserRole } from '../users/user.entity';

const trim = Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
const flag = Transform(({ value }) => (value === 'true' || value === true ? true : value === 'false' || value === false ? false : value));

export class PageQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit = 20;

  @IsOptional() @IsString() @MaxLength(100)
  search?: string;
}

// Users

export class UserListQuery extends PageQuery {
  @IsOptional() @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional() @IsEnum(UserPlan)
  plan?: UserPlan;

  @IsOptional() @flag @IsBoolean()
  active?: boolean;

  @IsOptional() @IsIn(['createdAt', 'lastActiveAt', 'totalAttempts', 'averageScore', 'scoringCredits'])
  sort: 'createdAt' | 'lastActiveAt' | 'totalAttempts' | 'averageScore' | 'scoringCredits' = 'createdAt';
}

export class CreateUserDto {
  @Transform(({ value }) => String(value ?? '').trim().toLowerCase()) @IsEmail()
  email: string;

  @trim @IsString() @Length(1, 100)
  fullName: string;

  @IsString() @Length(8, 72)
  password: string;

  @IsOptional() @IsEnum(UserRole)
  role?: UserRole;
}

export class UpdateUserDto {
  @IsOptional() @trim @IsString() @Length(1, 100)
  fullName?: string;

  @IsOptional() @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional() @IsBoolean()
  isActive?: boolean;

  @IsOptional() @IsString() @Length(8, 72)
  password?: string;
}

export class AdjustCreditsDto {
  @IsInt() @Min(-10_000) @Max(10_000) @NotEquals(0)
  delta: number;

  @trim @IsString() @Length(3, 300)
  note: string;

  /** Sent by the form so that a repeated request is applied once. */
  @IsUUID()
  requestId: string;
}

// Content

export class QuestionListQuery extends PageQuery {
  @IsOptional() @IsEnum(QuestionType)
  type?: QuestionType;

  @IsOptional() @IsEnum(QuestionSkill)
  skill?: QuestionSkill;

  @IsOptional() @IsEnum(QuestionLevel)
  level?: QuestionLevel;

  @IsOptional() @flag @IsBoolean()
  archived?: boolean;

  /** Only items that cannot be shown or marked. */
  @IsOptional() @flag @IsBoolean()
  broken?: boolean;
}

/** Empty text clears the field: the form sends null, never "missing". */
const text = (max: number) => (target: object, key: string) => {
  IsOptional()(target, key);
  IsString()(target, key);
  MaxLength(max)(target, key);
};

export class QuestionDto {
  @trim @IsString() @Matches(/^[A-Za-z0-9_-]{2,30}$/, { message: 'Mã câu chỉ gồm chữ không dấu, số, gạch ngang; 2 đến 30 ký tự' })
  code: string;

  @IsEnum(QuestionType, { message: 'Dạng câu không hợp lệ' })
  type: QuestionType;

  @text(500) title?: string | null;
  @text(50_000) content?: string | null;
  @text(50_000) transcript?: string | null;
  @text(20_000) suggestedAnswer?: string | null;
  @text(10_000) tips?: string | null;

  @IsOptional() @Matches(/^(https:\/\/|\/uploads\/)\S+$/, { message: 'Link audio phải bắt đầu bằng https://' })
  audioUrl?: string | null;

  @IsOptional() @Matches(/^(https:\/\/|\/uploads\/)\S+$/, { message: 'Link hình phải bắt đầu bằng https://' })
  imageUrl?: string | null;

  @IsOptional() @IsArray() @ArrayMaxSize(200)
  options?: any[] | null;

  @IsOptional()
  correctAnswer?: any;

  @IsOptional() @IsEnum(QuestionLevel)
  level?: QuestionLevel;

  @IsOptional() @IsBoolean()
  isTrending?: boolean;

  @IsOptional() @IsBoolean()
  isRepeated?: boolean;

  @IsOptional() @IsInt() @Min(0) @Max(600)
  prepTime?: number;

  @IsOptional() @IsInt() @Min(1) @Max(3600)
  responseTime?: number;
}

export class ImportQuestionsDto {
  /** Checked row by row in the service, so one bad row does not hide the others. */
  @IsArray() @ArrayMaxSize(1000) @IsObject({ each: true })
  rows: Record<string, any>[];

  @IsBoolean()
  dryRun: boolean;
}

export class ArchiveDto {
  @IsBoolean()
  archived: boolean;
}

export class SectionsDto {
  @IsUUID('all', { each: true }) @ArrayMaxSize(80) speaking: string[];
  @IsUUID('all', { each: true }) @ArrayMaxSize(20) writing: string[];
  @IsUUID('all', { each: true }) @ArrayMaxSize(40) reading: string[];
  @IsUUID('all', { each: true }) @ArrayMaxSize(40) listening: string[];
}

export class MockTestDto {
  @trim @IsString() @Matches(/^[A-Za-z0-9_-]{2,30}$/, { message: 'Mã đề chỉ gồm chữ không dấu, số, gạch ngang; 2 đến 30 ký tự' })
  code: string;

  @trim @IsString() @Length(1, 200)
  title: string;

  @text(2000) description?: string | null;

  @ValidateNested() @Type(() => SectionsDto)
  sections: SectionsDto;

  @IsInt() @Min(5) @Max(400)
  durationMinutes: number;

  @IsBoolean()
  isActive: boolean;
}

// Reviews

export class ReviewListQuery extends PageQuery {
  /** attention: failed, offline or without evidence. */
  @IsOptional() @IsIn(['attention', 'reviewed', 'all'])
  view: 'attention' | 'reviewed' | 'all' = 'attention';

  @IsOptional() @IsEnum(QuestionType)
  type?: QuestionType;

  @IsOptional() @IsUUID()
  userId?: string;
}

export class EditScoreDto {
  /** Trait marks for AI-marked tasks, or { content } for tasks with an answer key. */
  @IsObject()
  traits: Record<string, number>;

  @trim @IsString() @Length(5, 1000)
  reason: string;
}

export class ReasonDto {
  @trim @IsString() @Length(5, 1000)
  reason: string;
}

// Billing

export class PackDto {
  @trim @IsString() @Length(1, 60)
  name: string;

  @IsInt() @Min(1) @Max(10_000)
  credits: number;

  @IsInt() @Min(1000) @Max(100_000_000)
  amountVnd: number;

  @IsBoolean()
  isActive: boolean;

  @IsInt() @Min(0) @Max(1000)
  sortOrder: number;
}

export class PaymentListQuery extends PageQuery {
  @IsOptional() @IsEnum(PaymentStatus)
  status?: PaymentStatus;
}

export class RejectDto {
  @IsOptional() @IsString() @MaxLength(300)
  note?: string;
}
