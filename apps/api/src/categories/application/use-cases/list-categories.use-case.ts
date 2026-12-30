import { Inject, Injectable } from '@nestjs/common';
import { CategoryResponse, CategoryType } from '@finance/shared-types';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';

@Injectable()
export class ListCategoriesUseCase {
  constructor(
    @Inject(ICategoryRepository)
    private readonly categoryRepo: ICategoryRepository,
  ) {}

  async execute(
    userId: string,
    filters: { type?: CategoryType; includeArchived?: boolean } = {},
  ): Promise<CategoryResponse[]> {
    const categories = await this.categoryRepo.findAllByUserId(userId, {
      type: filters.type,
      includeArchived: filters.includeArchived ?? false,
    });

    return categories.map((c) => c.toResponse());
  }
}
