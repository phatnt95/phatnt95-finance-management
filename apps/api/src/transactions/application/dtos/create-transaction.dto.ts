import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TransactionType } from '@finance/shared-types';

export class CreateTransactionDto {
  @ApiProperty({ enum: TransactionType, example: TransactionType.EXPENSE })
  @IsEnum(TransactionType, { message: 'Invalid transaction type' })
  type!: TransactionType;

  @ApiProperty({ example: 150000, description: 'Transaction amount in VND (integer > 0)' })
  @IsInt({ message: 'Amount must be an integer' })
  @Min(1, { message: 'Amount must be greater than 0' })
  amount!: number;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', description: 'Source wallet ID' })
  @IsUUID('4', { message: 'walletId must be a valid UUID' })
  walletId!: string;

  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440001',
    description: 'Destination wallet ID (required for TRANSFER, forbidden for INCOME/EXPENSE)',
  })
  @IsOptional()
  @IsUUID('4', { message: 'toWalletId must be a valid UUID' })
  toWalletId?: string;

  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440002',
    description: 'Category ID (required for INCOME/EXPENSE, forbidden for TRANSFER)',
  })
  @IsOptional()
  @IsUUID('4', { message: 'categoryId must be a valid UUID' })
  categoryId?: string;

  @ApiPropertyOptional({ example: 'Ăn trưa văn phòng', description: 'Optional note (max 500 chars)' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500, { message: 'Note must not exceed 500 characters' })
  note?: string;

  @ApiPropertyOptional({
    example: '2026-12-29T08:00:00.000Z',
    description: 'Transaction occurrence timestamp (ISO 8601, defaults to now)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'occurredAt must be a valid ISO 8601 date string' })
  occurredAt?: string;
}
