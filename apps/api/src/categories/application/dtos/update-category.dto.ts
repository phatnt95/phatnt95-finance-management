import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCategoryDto {
  @ApiPropertyOptional({ example: 'Ăn vặt', description: 'Category name (1-100 chars)' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Category name must not be empty' })
  @MaxLength(100, { message: 'Category name must not exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({ example: 'Cookie', description: 'Lucide icon name' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string | null;

  @ApiPropertyOptional({ example: '#ec4899', description: 'Hex color code' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  color?: string | null;

  @ApiPropertyOptional({ example: false, description: 'Whether the category is archived' })
  @IsOptional()
  @IsBoolean()
  archived?: boolean;
}
