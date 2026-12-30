import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WalletType } from '@finance/shared-types';

export class CreateWalletDto {
  @ApiProperty({ example: 'Ví tiền mặt', description: 'Wallet name (1-100 chars)' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Wallet name must not be empty' })
  @MaxLength(100, { message: 'Wallet name must not exceed 100 characters' })
  name!: string;

  @ApiProperty({ enum: WalletType, example: WalletType.CASH, description: 'Wallet type' })
  @IsEnum(WalletType, { message: 'Invalid wallet type' })
  type!: WalletType;

  @ApiPropertyOptional({
    example: 500000,
    description: 'Initial balance in VND (integer, defaults to 0)',
    default: 0,
  })
  @IsOptional()
  @IsInt({ message: 'Initial balance must be an integer' })
  initialBalance?: number;

  @ApiPropertyOptional({ example: 'Wallet', description: 'Lucide icon name' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

  @ApiPropertyOptional({ example: '#10b981', description: 'Hex color code' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  color?: string;
}
