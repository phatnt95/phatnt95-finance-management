import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class DashboardSummaryQueryDto {
  @ApiPropertyOptional({
    example: '2026-12',
    description: 'Target month in YYYY-MM format (defaults to current month in timeZone)',
  })
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'month must be in YYYY-MM format',
  })
  month?: string;

  @ApiPropertyOptional({
    example: 'Asia/Ho_Chi_Minh',
    default: 'Asia/Ho_Chi_Minh',
    description: 'IANA time zone name',
  })
  @IsOptional()
  @IsString()
  timeZone?: string = 'Asia/Ho_Chi_Minh';

  @ApiPropertyOptional({
    example: 5,
    default: 5,
    minimum: 1,
    maximum: 50,
    description: 'Maximum number of recent transactions to return',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  recentLimit?: number = 5;
}
