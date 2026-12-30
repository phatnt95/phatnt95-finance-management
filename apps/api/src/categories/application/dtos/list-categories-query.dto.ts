import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CategoryType } from '@finance/shared-types';

export class ListCategoriesQueryDto {
  @ApiPropertyOptional({
    enum: CategoryType,
    description: 'Filter categories by type (INCOME or EXPENSE)',
  })
  @IsOptional()
  @IsEnum(CategoryType, { message: 'Invalid category type' })
  type?: CategoryType;

  @ApiPropertyOptional({
    example: false,
    description: 'Include archived categories in the result',
    default: false,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  includeArchived?: boolean;
}
