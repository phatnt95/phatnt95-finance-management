import { Inject, Injectable } from '@nestjs/common';
import { CategoryResponse } from '@finance/shared-types';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';
import { CategoryAlreadyExistsException } from '../../domain/errors/category.errors';
import { CreateCategoryDto } from '../dtos/create-category.dto';

@Injectable()
export class CreateCategoryUseCase {
  constructor(
    @Inject(ICategoryRepository)
    private readonly categoryRepo: ICategoryRepository,
  ) {}

  async execute(userId: string, dto: CreateCategoryDto): Promise<CategoryResponse> {
    const existing = await this.categoryRepo.findByUserIdNameAndType(userId, dto.name, dto.type);
    if (existing) {
      throw new CategoryAlreadyExistsException(dto.name, dto.type);
    }

    const created = await this.categoryRepo.create({
      userId,
      name: dto.name,
      type: dto.type,
      icon: dto.icon ?? null,
      color: dto.color ?? null,
      isDefault: false,
    });

    return created.toResponse();
  }
}
