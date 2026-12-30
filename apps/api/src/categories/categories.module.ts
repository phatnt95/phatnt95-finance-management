import { forwardRef, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CategoriesController } from './presentation/controllers/categories.controller';
import { SeedDefaultCategoriesUseCase } from './application/use-cases/seed-default-categories.use-case';
import { CreateCategoryUseCase } from './application/use-cases/create-category.use-case';
import { ListCategoriesUseCase } from './application/use-cases/list-categories.use-case';
import { GetCategoryUseCase } from './application/use-cases/get-category.use-case';
import { UpdateCategoryUseCase } from './application/use-cases/update-category.use-case';
import { ArchiveCategoryUseCase } from './application/use-cases/archive-category.use-case';
import { ICategoryRepository } from './domain/repositories/category.repository.interface';
import { PrismaCategoryRepository } from './infrastructure/repositories/prisma-category.repository';

@Module({
  imports: [forwardRef(() => AuthModule)],
  controllers: [CategoriesController],
  providers: [
    SeedDefaultCategoriesUseCase,
    CreateCategoryUseCase,
    ListCategoriesUseCase,
    GetCategoryUseCase,
    UpdateCategoryUseCase,
    ArchiveCategoryUseCase,
    {
      provide: ICategoryRepository,
      useClass: PrismaCategoryRepository,
    },
  ],
  exports: [SeedDefaultCategoriesUseCase, ICategoryRepository],
})
export class CategoriesModule {}
