/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { TransactionType } from '@finance/shared-types';
import { ListTransactionsUseCase } from './list-transactions.use-case';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';
import { Transaction } from '../../domain/entities/transaction.entity';
import { InvalidTransactionException } from '../../domain/errors/transaction.errors';

describe('ListTransactionsUseCase', () => {
  let useCase: ListTransactionsUseCase;
  let repoMock: jest.Mocked<ITransactionRepository>;

  beforeEach(async () => {
    repoMock = {
      createWithBalanceUpdate: jest.fn(),
      findById: jest.fn(),
      findAll: jest.fn(),
      updateWithBalanceUpdate: jest.fn(),
      deleteWithBalanceUpdate: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListTransactionsUseCase,
        { provide: ITransactionRepository, useValue: repoMock },
      ],
    }).compile();

    useCase = module.get<ListTransactionsUseCase>(ListTransactionsUseCase);
  });

  it('should return paginated transactions with filters', async () => {
    const now = new Date('2026-12-29T08:00:00.000Z');
    const tx = new Transaction(
      'tx-1',
      'user-1',
      TransactionType.EXPENSE,
      50000n,
      'wallet-1',
      'Ví tiền mặt',
      null,
      null,
      'cat-1',
      'Ăn uống',
      null,
      null,
      'Cà phê',
      now,
      now,
      now,
    );
    repoMock.findAll.mockResolvedValue({ items: [tx], total: 25 });

    const result = await useCase.execute('user-1', {
      walletId: 'wallet-1',
      type: TransactionType.EXPENSE,
      fromDate: '2026-12-01',
      toDate: '2026-12-31',
      search: 'cà phê',
      page: 2,
      limit: 10,
    });

    expect(repoMock.findAll).toHaveBeenCalledWith({
      userId: 'user-1',
      walletId: 'wallet-1',
      categoryId: undefined,
      type: TransactionType.EXPENSE,
      fromDate: new Date('2026-12-01'),
      toDate: new Date('2026-12-31T23:59:59.999Z'),
      search: 'cà phê',
      page: 2,
      limit: 10,
    });
    expect(result.items).toHaveLength(1);
    expect(result.pagination).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
  });

  it('should throw InvalidTransactionException when fromDate > toDate', async () => {
    await expect(
      useCase.execute('user-1', {
        fromDate: '2026-12-31',
        toDate: '2026-12-01',
      }),
    ).rejects.toThrow(InvalidTransactionException);
    expect(repoMock.findAll).not.toHaveBeenCalled();
  });

  it('should throw InvalidTransactionException when limit > 100', async () => {
    await expect(
      useCase.execute('user-1', {
        limit: 101,
      }),
    ).rejects.toThrow(InvalidTransactionException);
    expect(repoMock.findAll).not.toHaveBeenCalled();
  });
});
