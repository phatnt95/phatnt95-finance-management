import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CategoryType, ImportStatementItemDto } from '@finance/shared-types';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class ImportStatementItemInputDto implements ImportStatementItemDto {
  @ApiProperty({ enum: CategoryType, example: CategoryType.EXPENSE })
  @IsEnum(CategoryType)
  type!: CategoryType;

  @ApiProperty({ example: 150000, minimum: 1 })
  @IsInt()
  @Min(1)
  amount!: number;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ example: '2026-12-20T10:30:00.000Z' })
  @IsISO8601()
  occurredAt!: string;

  @ApiPropertyOptional({ example: 'GrabBike di lam', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class ImportStatementDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  walletId!: string;

  @ApiProperty({ type: [ImportStatementItemInputDto], minItems: 1, maxItems: 500 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => ImportStatementItemInputDto)
  items!: ImportStatementItemInputDto[];
}
