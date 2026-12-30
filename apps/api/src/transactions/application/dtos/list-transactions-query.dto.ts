import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TransactionType } from '@finance/shared-types';

export class ListTransactionsQueryDto {
  @ApiPropertyOptional({ description: 'Filter by wallet ID (matches source or destination wallet)' })
  @IsOptional()
  @IsUUID('4', { message: 'walletId must be a valid UUID' })
  walletId?: string;

  @ApiPropertyOptional({ description: 'Filter by category ID' })
  @IsOptional()
  @IsUUID('4', { message: 'categoryId must be a valid UUID' })
  categoryId?: string;

  @ApiPropertyOptional({ enum: TransactionType, description: 'Filter by transaction type' })
  @IsOptional()
  @IsEnum(TransactionType, { message: 'Invalid transaction type' })
  type?: TransactionType;

  @ApiPropertyOptional({ example: '2026-12-01', description: 'Start date (ISO 8601)' })
  @IsOptional()
  @IsDateString({}, { message: 'fromDate must be a valid ISO 8601 date string' })
  fromDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'End date (ISO 8601)' })
  @IsOptional()
  @IsDateString({}, { message: 'toDate must be a valid ISO 8601 date string' })
  toDate?: string;

  @ApiPropertyOptional({ description: 'Case-insensitive search on note' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
