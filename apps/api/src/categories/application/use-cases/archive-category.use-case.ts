import { Inject, Injectable } from '@nestjs/common';
import { CategoryResponse } from '@finance/shared-types';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';
import {
  CategoryForbiddenException,
  CategoryNotFoundException,
} from '../../domain/errors/category.errors';

@Injectable()
export class ArchiveCategoryUseCase {
  constructor(
    @Inject(ICategoryRepository)
    private readonly categoryRepo: ICategoryRepository,
  ) {}

  async execute(userId: string, categoryId: string): Promise<CategoryResponse> {
    const existing = await this.categoryRepo.findById(categoryId);
    if (!existing) {
      throw new CategoryNotFoundException(categoryId);
    }
    if (existing.userId !== userId) {
      throw new CategoryForbiddenException();
    }

    const archived = await this.categoryRepo.archive(categoryId);
    return archived.toResponse();
  }
}
