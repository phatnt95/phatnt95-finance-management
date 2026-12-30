/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { CategoryType } from '@finance/shared-types';
import { ListCategoriesUseCase } from './list-categories.use-case';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';
import { Category } from '../../domain/entities/category.entity';

describe('ListCategoriesUseCase', () => {
  let useCase: ListCategoriesUseCase;
  let categoryRepoMock: jest.Mocked<ICategoryRepository>;

  beforeEach(async () => {
    categoryRepoMock = {
      create: jest.fn(),
      createMany: jest.fn(),
      findAllByUserId: jest.fn(),
      findById: jest.fn(),
      findByUserIdNameAndType: jest.fn(),
      update: jest.fn(),
      archive: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListCategoriesUseCase,
        { provide: ICategoryRepository, useValue: categoryRepoMock },
      ],
    }).compile();

    useCase = module.get<ListCategoriesUseCase>(ListCategoriesUseCase);
  });

  it('should list categories with type and includeArchived filters', async () => {
    const now = new Date();
    categoryRepoMock.findAllByUserId.mockResolvedValue([
      new Category('c1', 'u1', 'Ăn uống', CategoryType.EXPENSE, 'Utensils', '#f97316', true, false, now, now),
    ]);

    const result = await useCase.execute('u1', {
      type: CategoryType.EXPENSE,
      includeArchived: false,
    });

    expect(categoryRepoMock.findAllByUserId).toHaveBeenCalledWith('u1', {
      type: CategoryType.EXPENSE,
      includeArchived: false,
    });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Ăn uống');
  });
});
