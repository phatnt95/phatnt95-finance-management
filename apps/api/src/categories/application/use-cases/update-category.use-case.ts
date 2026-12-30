import { Inject, Injectable } from '@nestjs/common';
import { CategoryResponse } from '@finance/shared-types';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';
import {
  CategoryAlreadyExistsException,
  CategoryForbiddenException,
  CategoryNotFoundException,
} from '../../domain/errors/category.errors';
import { UpdateCategoryDto } from '../dtos/update-category.dto';

@Injectable()
export class UpdateCategoryUseCase {
  constructor(
    @Inject(ICategoryRepository)
    private readonly categoryRepo: ICategoryRepository,
  ) {}

  async execute(
    userId: string,
    categoryId: string,
    dto: UpdateCategoryDto,
  ): Promise<CategoryResponse> {
    const existing = await this.categoryRepo.findById(categoryId);
    if (!existing) {
      throw new CategoryNotFoundException(categoryId);
    }
    if (existing.userId !== userId) {
      throw new CategoryForbiddenException();
    }

    if (dto.name !== undefined && dto.name !== existing.name) {
      const duplicate = await this.categoryRepo.findByUserIdNameAndType(
        userId,
        dto.name,
        existing.type,
      );
      if (duplicate && duplicate.id !== categoryId) {
        throw new CategoryAlreadyExistsException(dto.name, existing.type);
      }
    }

    const updated = await this.categoryRepo.update(categoryId, {
      name: dto.name,
      icon: dto.icon,
      color: dto.color,
      archived: dto.archived,
    });

    return updated.toResponse();
  }
}
