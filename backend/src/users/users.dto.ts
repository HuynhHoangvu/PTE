import { IsOptional, IsString, IsUrl, Length } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional() @IsString() @Length(1, 100)
  fullName?: string;

  @IsOptional() @IsUrl({ protocols: ['https'] })
  avatarUrl?: string;
}
