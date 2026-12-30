/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { CategoryType } from '@finance/shared-types';
import { CreateCategoryUseCase } from './create-category.use-case';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';
import { Category } from '../../domain/entities/category.entity';
import { CategoryAlreadyExistsException } from '../../domain/errors/category.errors';

describe('CreateCategoryUseCase', () => {
  let useCase: CreateCategoryUseCase;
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
        CreateCategoryUseCase,
        { provide: ICategoryRepository, useValue: categoryRepoMock },
      ],
    }).compile();

    useCase = module.get<CreateCategoryUseCase>(CreateCategoryUseCase);
  });

  it('should create a non-default category when name and type are unique', async () => {
    const now = new Date();
    categoryRepoMock.findByUserIdNameAndType.mockResolvedValue(null);
    categoryRepoMock.create.mockResolvedValue(
      new Category(
        'cat-1',
        'user-1',
        'Cà phê',
        CategoryType.EXPENSE,
        'Coffee',
        '#f97316',
        false,
        false,
        now,
        now,
      ),
    );

    const result = await useCase.execute('user-1', {
      name: 'Cà phê',
      type: CategoryType.EXPENSE,
      icon: 'Coffee',
      color: '#f97316',
    });

    expect(categoryRepoMock.create).toHaveBeenCalledWith({
      userId: 'user-1',
      name: 'Cà phê',
      type: CategoryType.EXPENSE,
      icon: 'Coffee',
      color: '#f97316',
      isDefault: false,
    });
    expect(result.isDefault).toBe(false);
    expect(result.name).toBe('Cà phê');
  });

  it('should throw ConflictException if category with same name and type exists', async () => {
    const now = new Date();
    categoryRepoMock.findByUserIdNameAndType.mockResolvedValue(
      new Category(
        'cat-existing',
        'user-1',
        'Ăn uống',
        CategoryType.EXPENSE,
        null,
        null,
        true,
        false,
        now,
        now,
      ),
    );

    await expect(
      useCase.execute('user-1', {
        name: 'Ăn uống',
        type: CategoryType.EXPENSE,
      }),
    ).rejects.toThrow(CategoryAlreadyExistsException);
    expect(categoryRepoMock.create).not.toHaveBeenCalled();
  });
});
