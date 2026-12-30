/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { CategoryType } from '@finance/shared-types';
import { GetCategoryUseCase } from './get-category.use-case';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';
import { Category } from '../../domain/entities/category.entity';
import {
  CategoryForbiddenException,
  CategoryNotFoundException,
} from '../../domain/errors/category.errors';

describe('GetCategoryUseCase', () => {
  let useCase: GetCategoryUseCase;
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
        GetCategoryUseCase,
        { provide: ICategoryRepository, useValue: categoryRepoMock },
      ],
    }).compile();

    useCase = module.get<GetCategoryUseCase>(GetCategoryUseCase);
  });

  it('should return category if owned by user', async () => {
    const now = new Date();
    categoryRepoMock.findById.mockResolvedValue(
      new Category('c1', 'u1', 'Lương', CategoryType.INCOME, 'Briefcase', '#10b981', true, false, now, now),
    );

    const result = await useCase.execute('u1', 'c1');
    expect(result.id).toBe('c1');
  });

  it('should throw NotFoundException if category does not exist', async () => {
    categoryRepoMock.findById.mockResolvedValue(null);
    await expect(useCase.execute('u1', 'missing')).rejects.toThrow(CategoryNotFoundException);
  });

  it('should throw ForbiddenException if category belongs to another user', async () => {
    const now = new Date();
    categoryRepoMock.findById.mockResolvedValue(
      new Category('c1', 'u2', 'Lương', CategoryType.INCOME, null, null, true, false, now, now),
    );
    await expect(useCase.execute('u1', 'c1')).rejects.toThrow(CategoryForbiddenException);
  });
});
