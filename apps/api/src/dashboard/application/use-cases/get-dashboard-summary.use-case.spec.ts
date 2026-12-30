/* eslint-disable @typescript-eslint/no-explicit-any */
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TransactionType } from '@finance/shared-types';
import { GetDashboardSummaryUseCase } from './get-dashboard-summary.use-case';
import { IDashboardRepository } from '../../domain/repositories/dashboard.repository.interface';
import { Transaction } from '../../../transactions/domain/entities/transaction.entity';

describe('GetDashboardSummaryUseCase', () => {
  let useCase: GetDashboardSummaryUseCase;
  let repoMock: jest.Mocked<IDashboardRepository>;

  beforeEach(async () => {
    repoMock = {
      getMonthlySummaryData: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetDashboardSummaryUseCase,
        { provide: IDashboardRepository, useValue: repoMock },
      ],
    }).compile();

    useCase = module.get<GetDashboardSummaryUseCase>(GetDashboardSummaryUseCase);
  });

  it('AC4: should return totalBalance, income/expense/net, category breakdown percentages, and recentTransactions', async () => {
    const now = new Date('2026-12-15T10:00:00.000Z');
    const recentTx = new Transaction(
      'tx-1',
      'user-1',
      TransactionType.EXPENSE,
      200000n,
      'w-1',
      'Ví tiền mặt',
      null,
      null,
      'cat-1',
      'Ăn uống',
      'Utensils',
      '#ef4444',
      'Cơm trưa',
      now,
      now,
      now,
    );

    repoMock.getMonthlySummaryData.mockResolvedValue({
      totalBalance: 5000000n,
      totalIncome: 10000000n,
      totalExpense: 3000000n,
      categoryAggregates: [
        {
          type: TransactionType.EXPENSE,
          categoryId: 'cat-2',
          categoryName: 'Nhà cửa',
          categoryIcon: 'Home',
          categoryColor: '#3b82f6',
          amount: 2000000n,
        },
        {
          type: TransactionType.EXPENSE,
          categoryId: 'cat-1',
          categoryName: 'Ăn uống',
          categoryIcon: 'Utensils',
          categoryColor: '#ef4444',
          amount: 1000000n,
        },
        {
          type: TransactionType.INCOME,
          categoryId: 'cat-3',
          categoryName: 'Lương',
          categoryIcon: 'Banknote',
          categoryColor: '#10b981',
          amount: 10000000n,
        },
      ],
      recentTransactions: [recentTx],
    });

    const result = await useCase.execute('user-1', {
      month: '2026-12',
      timeZone: 'Asia/Ho_Chi_Minh',
      recentLimit: 5,
    });

    // 2026-12-01 00:00:00 +07:00 = 2026-11-30T17:00:00.000Z
    // 2027-01-01 00:00:00 +07:00 = 2026-12-31T17:00:00.000Z
    expect(repoMock.getMonthlySummaryData).toHaveBeenCalledWith(
      'user-1',
      new Date('2026-11-30T17:00:00.000Z'),
      new Date('2026-12-31T17:00:00.000Z'),
      5,
    );

    expect(result.month).toBe('2026-12');
    expect(result.timeZone).toBe('Asia/Ho_Chi_Minh');
    expect(result.totalBalance).toBe(5000000);
    expect(result.totalIncome).toBe(10000000);
    expect(result.totalExpense).toBe(3000000);
    expect(result.netIncome).toBe(7000000);

    expect(result.expenseByCategory).toEqual([
      {
        categoryId: 'cat-2',
        categoryName: 'Nhà cửa',
        categoryIcon: 'Home',
        categoryColor: '#3b82f6',
        amount: 2000000,
        percentage: 66.7,
      },
      {
        categoryId: 'cat-1',
        categoryName: 'Ăn uống',
        categoryIcon: 'Utensils',
        categoryColor: '#ef4444',
        amount: 1000000,
        percentage: 33.3,
      },
    ]);
    expect(result.incomeByCategory).toEqual([
      {
        categoryId: 'cat-3',
        categoryName: 'Lương',
        categoryIcon: 'Banknote',
        categoryColor: '#10b981',
        amount: 10000000,
        percentage: 100,
      },
    ]);
    expect(result.recentTransactions).toHaveLength(1);
    expect(result.recentTransactions[0].id).toBe('tx-1');
  });

  it('should return zeros and empty arrays when month has no transactions', async () => {
    repoMock.getMonthlySummaryData.mockResolvedValue({
      totalBalance: 0n,
      totalIncome: 0n,
      totalExpense: 0n,
      categoryAggregates: [],
      recentTransactions: [],
    });

    const result = await useCase.execute('user-1', {
      month: '2026-01',
      timeZone: 'UTC',
    });

    expect(repoMock.getMonthlySummaryData).toHaveBeenCalledWith(
      'user-1',
      new Date('2026-01-01T00:00:00.000Z'),
      new Date('2026-02-01T00:00:00.000Z'),
      5,
    );
    expect(result).toEqual({
      month: '2026-01',
      timeZone: 'UTC',
      totalBalance: 0,
      totalIncome: 0,
      totalExpense: 0,
      netIncome: 0,
      expenseByCategory: [],
      incomeByCategory: [],
      recentTransactions: [],
    });
  });

  it('should throw BadRequestException when month format is invalid', async () => {
    await expect(
      useCase.execute('user-1', { month: '2026-13' }),
    ).rejects.toThrow(BadRequestException);
    expect(repoMock.getMonthlySummaryData).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when timeZone is invalid', async () => {
    await expect(
      useCase.execute('user-1', { month: '2026-12', timeZone: 'Invalid/Timezone' }),
    ).rejects.toThrow(BadRequestException);
    expect(repoMock.getMonthlySummaryData).not.toHaveBeenCalled();
  });
});
