/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { TransactionType } from '@finance/shared-types';
import { CreateTransactionUseCase } from './create-transaction.use-case';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';
import { Transaction } from '../../domain/entities/transaction.entity';
import {
  InsufficientBalanceException,
  InvalidTransactionException,
} from '../../domain/errors/transaction.errors';

describe('CreateTransactionUseCase', () => {
  let useCase: CreateTransactionUseCase;
  let repoMock: jest.Mocked<ITransactionRepository>;

  const now = new Date('2026-12-29T08:00:00.000Z');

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
        CreateTransactionUseCase,
        { provide: ITransactionRepository, useValue: repoMock },
      ],
    }).compile();

    useCase = module.get<CreateTransactionUseCase>(CreateTransactionUseCase);
  });

  it('should create an EXPENSE transaction and return serialized number amount', async () => {
    const created = new Transaction(
      'tx-1',
      'user-1',
      TransactionType.EXPENSE,
      150000n,
      'wallet-1',
      'Ví tiền mặt',
      null,
      null,
      'cat-1',
      'Ăn uống',
      'Utensils',
      '#ef4444',
      'Ăn trưa',
      now,
      now,
      now,
    );
    repoMock.createWithBalanceUpdate.mockResolvedValue(created);

    const result = await useCase.execute('user-1', {
      type: TransactionType.EXPENSE,
      amount: 150000,
      walletId: 'wallet-1',
      categoryId: 'cat-1',
      note: 'Ăn trưa',
      occurredAt: now.toISOString(),
    });

    expect(repoMock.createWithBalanceUpdate).toHaveBeenCalledWith({
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 150000n,
      walletId: 'wallet-1',
      toWalletId: null,
      categoryId: 'cat-1',
      note: 'Ăn trưa',
      occurredAt: now,
    });
    expect(result.amount).toBe(150000);
    expect(result.walletName).toBe('Ví tiền mặt');
    expect(result.categoryName).toBe('Ăn uống');
  });

  it('should create an INCOME transaction', async () => {
    const created = new Transaction(
      'tx-2',
      'user-1',
      TransactionType.INCOME,
      5000000n,
      'wallet-1',
      'Ngân hàng',
      null,
      null,
      'cat-2',
      'Lương',
      'Banknote',
      '#10b981',
      null,
      now,
      now,
      now,
    );
    repoMock.createWithBalanceUpdate.mockResolvedValue(created);

    const result = await useCase.execute('user-1', {
      type: TransactionType.INCOME,
      amount: 5000000,
      walletId: 'wallet-1',
      categoryId: 'cat-2',
    });

    expect(result.type).toBe(TransactionType.INCOME);
    expect(result.amount).toBe(5000000);
  });

  it('should create a TRANSFER transaction', async () => {
    const created = new Transaction(
      'tx-3',
      'user-1',
      TransactionType.TRANSFER,
      300000n,
      'wallet-1',
      'Ngân hàng',
      'wallet-2',
      'Ví tiền mặt',
      null,
      null,
      null,
      null,
      'Rút tiền mặt',
      now,
      now,
      now,
    );
    repoMock.createWithBalanceUpdate.mockResolvedValue(created);

    const result = await useCase.execute('user-1', {
      type: TransactionType.TRANSFER,
      amount: 300000,
      walletId: 'wallet-1',
      toWalletId: 'wallet-2',
      note: 'Rút tiền mặt',
    });

    expect(result.toWalletId).toBe('wallet-2');
    expect(result.toWalletName).toBe('Ví tiền mặt');
    expect(result.categoryId).toBeNull();
  });

  it('should throw InvalidTransactionException when amount <= 0 or non-integer', async () => {
    await expect(
      useCase.execute('user-1', {
        type: TransactionType.EXPENSE,
        amount: 0,
        walletId: 'wallet-1',
        categoryId: 'cat-1',
      }),
    ).rejects.toThrow(InvalidTransactionException);

    await expect(
      useCase.execute('user-1', {
        type: TransactionType.EXPENSE,
        amount: 100.5,
        walletId: 'wallet-1',
        categoryId: 'cat-1',
      }),
    ).rejects.toThrow(InvalidTransactionException);

    expect(repoMock.createWithBalanceUpdate).not.toHaveBeenCalled();
  });

  it('should throw InvalidTransactionException when categoryId is missing for INCOME/EXPENSE', async () => {
    await expect(
      useCase.execute('user-1', {
        type: TransactionType.EXPENSE,
        amount: 100000,
        walletId: 'wallet-1',
      }),
    ).rejects.toThrow(InvalidTransactionException);
  });

  it('should throw InvalidTransactionException when toWalletId is provided for INCOME/EXPENSE', async () => {
    await expect(
      useCase.execute('user-1', {
        type: TransactionType.INCOME,
        amount: 100000,
        walletId: 'wallet-1',
        toWalletId: 'wallet-2',
        categoryId: 'cat-1',
      }),
    ).rejects.toThrow(InvalidTransactionException);
  });

  it('should throw InvalidTransactionException when toWalletId is missing or equals walletId for TRANSFER', async () => {
    await expect(
      useCase.execute('user-1', {
        type: TransactionType.TRANSFER,
        amount: 100000,
        walletId: 'wallet-1',
      }),
    ).rejects.toThrow(InvalidTransactionException);

    await expect(
      useCase.execute('user-1', {
        type: TransactionType.TRANSFER,
        amount: 100000,
        walletId: 'wallet-1',
        toWalletId: 'wallet-1',
      }),
    ).rejects.toThrow(InvalidTransactionException);
  });

  it('should throw InvalidTransactionException when categoryId is provided for TRANSFER', async () => {
    await expect(
      useCase.execute('user-1', {
        type: TransactionType.TRANSFER,
        amount: 100000,
        walletId: 'wallet-1',
        toWalletId: 'wallet-2',
        categoryId: 'cat-1',
      }),
    ).rejects.toThrow(InvalidTransactionException);
  });

  it('should propagate InsufficientBalanceException from repository', async () => {
    repoMock.createWithBalanceUpdate.mockRejectedValue(new InsufficientBalanceException('CASH'));

    await expect(
      useCase.execute('user-1', {
        type: TransactionType.EXPENSE,
        amount: 600000,
        walletId: 'wallet-1',
        categoryId: 'cat-1',
      }),
    ).rejects.toThrow(InsufficientBalanceException);
  });
});
