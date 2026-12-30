import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CategoryType } from '@finance/shared-types';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Cà phê', description: 'Category name (1-100 chars)' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Category name must not be empty' })
  @MaxLength(100, { message: 'Category name must not exceed 100 characters' })
  name!: string;

  @ApiProperty({ enum: CategoryType, example: CategoryType.EXPENSE, description: 'Category type' })
  @IsEnum(CategoryType, { message: 'Invalid category type' })
  type!: CategoryType;

  @ApiPropertyOptional({ example: 'Coffee', description: 'Lucide icon name' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

  @ApiPropertyOptional({ example: '#f97316', description: 'Hex color code' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  color?: string;
}
