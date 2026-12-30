/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { CategoryType } from '@finance/shared-types';
import { SeedDefaultCategoriesUseCase } from './seed-default-categories.use-case';
import { ICategoryRepository } from '../../domain/repositories/category.repository.interface';

describe('SeedDefaultCategoriesUseCase', () => {
  let useCase: SeedDefaultCategoriesUseCase;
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
        SeedDefaultCategoriesUseCase,
        { provide: ICategoryRepository, useValue: categoryRepoMock },
      ],
    }).compile();

    useCase = module.get<SeedDefaultCategoriesUseCase>(SeedDefaultCategoriesUseCase);
  });

  it('should seed 16 default categories (12 EXPENSE, 4 INCOME) for user', async () => {
    categoryRepoMock.createMany.mockResolvedValue(16);

    const count = await useCase.execute('user-1');

    expect(count).toBe(16);
    expect(categoryRepoMock.createMany).toHaveBeenCalledTimes(1);
    const passedItems = categoryRepoMock.createMany.mock.calls[0][0];
    expect(passedItems).toHaveLength(16);
    expect(passedItems.filter((c) => c.type === CategoryType.EXPENSE)).toHaveLength(12);
    expect(passedItems.filter((c) => c.type === CategoryType.INCOME)).toHaveLength(4);
    expect(passedItems.every((c) => c.userId === 'user-1' && c.isDefault === true)).toBe(true);
    expect(passedItems.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        'Dịch vụ số',
        'Hiếu hỷ',
        'Tiết kiệm cho con',
        'Trả nợ tín dụng',
      ]),
    );
  });
});
