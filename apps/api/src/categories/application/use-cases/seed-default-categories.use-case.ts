import { Inject, Injectable } from '@nestjs/common';
import { DEFAULT_CATEGORIES } from '../../domain/constants/default-categories';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';

@Injectable()
export class SeedDefaultCategoriesUseCase {
  constructor(
    @Inject(ICategoryRepository)
    private readonly categoryRepo: ICategoryRepository,
  ) {}

  async execute(userId: string): Promise<number> {
    const items = DEFAULT_CATEGORIES.map((cat) => ({
      userId,
      name: cat.name,
      type: cat.type,
      icon: cat.icon,
      color: cat.color,
      isDefault: true,
    }));

    return this.categoryRepo.createMany(items);
  }
}
