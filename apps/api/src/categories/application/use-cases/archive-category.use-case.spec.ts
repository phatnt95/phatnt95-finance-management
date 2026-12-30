/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { CategoryType } from '@finance/shared-types';
import { ArchiveCategoryUseCase } from './archive-category.use-case';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';
import { Category } from '../../domain/entities/category.entity';
import {
  CategoryForbiddenException,
  CategoryNotFoundException,
} from '../../domain/errors/category.errors';

describe('ArchiveCategoryUseCase', () => {
  let useCase: ArchiveCategoryUseCase;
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
        ArchiveCategoryUseCase,
        { provide: ICategoryRepository, useValue: categoryRepoMock },
      ],
    }).compile();

    useCase = module.get<ArchiveCategoryUseCase>(ArchiveCategoryUseCase);
  });

  it('should archive category owned by user', async () => {
    const now = new Date();
    categoryRepoMock.findById.mockResolvedValue(
      new Category('c1', 'u1', 'Old', CategoryType.EXPENSE, null, null, false, false, now, now),
    );
    categoryRepoMock.archive.mockResolvedValue(
      new Category('c1', 'u1', 'Old', CategoryType.EXPENSE, null, null, false, true, now, now),
    );

    const result = await useCase.execute('u1', 'c1');
    expect(categoryRepoMock.archive).toHaveBeenCalledWith('c1');
    expect(result.archived).toBe(true);
  });

  it('should throw NotFoundException if category does not exist', async () => {
    categoryRepoMock.findById.mockResolvedValue(null);
    await expect(useCase.execute('u1', 'missing')).rejects.toThrow(CategoryNotFoundException);
  });

  it('should throw ForbiddenException if category belongs to another user', async () => {
    const now = new Date();
    categoryRepoMock.findById.mockResolvedValue(
      new Category('c1', 'u2', 'Old', CategoryType.EXPENSE, null, null, false, false, now, now),
    );
    await expect(useCase.execute('u1', 'c1')).rejects.toThrow(CategoryForbiddenException);
  });
});
