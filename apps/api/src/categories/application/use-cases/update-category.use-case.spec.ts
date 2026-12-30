/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { CategoryType } from '@finance/shared-types';
import { UpdateCategoryUseCase } from './update-category.use-case';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';
import { Category } from '../../domain/entities/category.entity';
import {
  CategoryAlreadyExistsException,
  CategoryForbiddenException,
  CategoryNotFoundException,
} from '../../domain/errors/category.errors';

describe('UpdateCategoryUseCase', () => {
  let useCase: UpdateCategoryUseCase;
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
        UpdateCategoryUseCase,
        { provide: ICategoryRepository, useValue: categoryRepoMock },
      ],
    }).compile();

    useCase = module.get<UpdateCategoryUseCase>(UpdateCategoryUseCase);
  });

  it('should update category when owned by user and name does not conflict', async () => {
    const now = new Date();
    categoryRepoMock.findById.mockResolvedValue(
      new Category('c1', 'u1', 'Old', CategoryType.EXPENSE, null, null, false, false, now, now),
    );
    categoryRepoMock.findByUserIdNameAndType.mockResolvedValue(null);
    categoryRepoMock.update.mockResolvedValue(
      new Category('c1', 'u1', 'New', CategoryType.EXPENSE, 'Coffee', '#fff', false, false, now, now),
    );

    const result = await useCase.execute('u1', 'c1', { name: 'New', icon: 'Coffee', color: '#fff' });
    expect(result.name).toBe('New');
  });

  it('should throw NotFoundException if category does not exist', async () => {
    categoryRepoMock.findById.mockResolvedValue(null);
    await expect(useCase.execute('u1', 'missing', { name: 'X' })).rejects.toThrow(
      CategoryNotFoundException,
    );
  });

  it('should throw ForbiddenException if category belongs to another user', async () => {
    const now = new Date();
    categoryRepoMock.findById.mockResolvedValue(
      new Category('c1', 'u2', 'Old', CategoryType.EXPENSE, null, null, false, false, now, now),
    );
    await expect(useCase.execute('u1', 'c1', { name: 'X' })).rejects.toThrow(
      CategoryForbiddenException,
    );
  });

  it('should throw ConflictException if renaming to an existing category name of same type', async () => {
    const now = new Date();
    categoryRepoMock.findById.mockResolvedValue(
      new Category('c1', 'u1', 'Old', CategoryType.EXPENSE, null, null, false, false, now, now),
    );
    categoryRepoMock.findByUserIdNameAndType.mockResolvedValue(
      new Category('c2', 'u1', 'Ăn uống', CategoryType.EXPENSE, null, null, true, false, now, now),
    );

    await expect(useCase.execute('u1', 'c1', { name: 'Ăn uống' })).rejects.toThrow(
      CategoryAlreadyExistsException,
    );
  });
});
