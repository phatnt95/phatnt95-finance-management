import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { WalletType } from '@finance/shared-types';

export class UpdateWalletDto {
  @ApiPropertyOptional({ example: 'Ví chi tiêu', description: 'Wallet name (1-100 chars)' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Wallet name must not be empty' })
  @MaxLength(100, { message: 'Wallet name must not exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({ enum: WalletType, example: WalletType.BANK, description: 'Wallet type' })
  @IsOptional()
  @IsEnum(WalletType, { message: 'Invalid wallet type' })
  type?: WalletType;

  @ApiPropertyOptional({ example: 'CreditCard', description: 'Lucide icon name' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string | null;

  @ApiPropertyOptional({ example: '#3b82f6', description: 'Hex color code' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  color?: string | null;

  @ApiPropertyOptional({ example: false, description: 'Whether the wallet is archived' })
  @IsOptional()
  @IsBoolean()
  archived?: boolean;
}
