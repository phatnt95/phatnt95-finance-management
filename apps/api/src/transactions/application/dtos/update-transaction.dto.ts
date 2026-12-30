import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TransactionType } from '@finance/shared-types';

export class UpdateTransactionDto {
  @ApiPropertyOptional({ enum: TransactionType, example: TransactionType.EXPENSE })
  @IsOptional()
  @IsEnum(TransactionType, { message: 'Invalid transaction type' })
  type?: TransactionType;

  @ApiPropertyOptional({ example: 200000, description: 'Transaction amount in VND (integer > 0)' })
  @IsOptional()
  @IsInt({ message: 'Amount must be an integer' })
  @Min(1, { message: 'Amount must be greater than 0' })
  amount?: number;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @IsOptional()
  @IsUUID('4', { message: 'walletId must be a valid UUID' })
  walletId?: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440001', nullable: true })
  @IsOptional()
  @ValidateIf((_, value: unknown) => value !== null)
  @IsUUID('4', { message: 'toWalletId must be a valid UUID' })
  toWalletId?: string | null;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440002', nullable: true })
  @IsOptional()
  @ValidateIf((_, value: unknown) => value !== null)
  @IsUUID('4', { message: 'categoryId must be a valid UUID' })
  categoryId?: string | null;

  @ApiPropertyOptional({ example: 'Cập nhật ghi chú', nullable: true })
  @IsOptional()
  @ValidateIf((_, value: unknown) => value !== null)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500, { message: 'Note must not exceed 500 characters' })
  note?: string | null;

  @ApiPropertyOptional({ example: '2026-12-29T09:00:00.000Z' })
  @IsOptional()
  @IsDateString({}, { message: 'occurredAt must be a valid ISO 8601 date string' })
  occurredAt?: string;
}
