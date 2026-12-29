import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateMusicSettingsDto {
  @IsOptional() @IsString() tonic?: string;
  @IsOptional() @IsString() keySignature?: string;
  @IsOptional() @IsInt() @Min(30) @Max(240) tempoBpm?: number;
  @IsOptional() @IsString() timeSignature?: string;
}
