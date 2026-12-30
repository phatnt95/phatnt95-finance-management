import { Inject, Injectable } from '@nestjs/common';
import { CategoryResponse } from '@finance/shared-types';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';
import {
  CategoryForbiddenException,
  CategoryNotFoundException,
} from '../../domain/errors/category.errors';

@Injectable()
export class GetCategoryUseCase {
  constructor(
    @Inject(ICategoryRepository)
    private readonly categoryRepo: ICategoryRepository,
  ) {}

  async execute(userId: string, categoryId: string): Promise<CategoryResponse> {
    const category = await this.categoryRepo.findById(categoryId);
    if (!category) {
      throw new CategoryNotFoundException(categoryId);
    }
    if (category.userId !== userId) {
      throw new CategoryForbiddenException();
    }

    return category.toResponse();
  }
}
