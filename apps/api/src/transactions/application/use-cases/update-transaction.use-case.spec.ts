/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { TransactionType } from '@finance/shared-types';
import { UpdateTransactionUseCase } from './update-transaction.use-case';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';
import { Transaction } from '../../domain/entities/transaction.entity';
import {
  InsufficientBalanceException,
  InvalidTransactionException,
} from '../../domain/errors/transaction.errors';

describe('UpdateTransactionUseCase', () => {
  let useCase: UpdateTransactionUseCase;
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
        UpdateTransactionUseCase,
        { provide: ITransactionRepository, useValue: repoMock },
      ],
    }).compile();

    useCase = module.get<UpdateTransactionUseCase>(UpdateTransactionUseCase);
  });

  it('should update transaction and return response', async () => {
    const now = new Date();
    const updated = new Transaction(
      'tx-1',
      'user-1',
      TransactionType.EXPENSE,
      200000n,
      'wallet-1',
      'Ví tiền mặt',
      null,
      null,
      'cat-1',
      'Ăn uống',
      null,
      null,
      'Updated note',
      now,
      now,
      now,
    );
    repoMock.updateWithBalanceUpdate.mockResolvedValue(updated);

    const result = await useCase.execute('user-1', 'tx-1', {
      amount: 200000,
      note: 'Updated note',
    });

    expect(repoMock.updateWithBalanceUpdate).toHaveBeenCalledWith('tx-1', 'user-1', {
      type: undefined,
      amount: 200000n,
      walletId: undefined,
      toWalletId: undefined,
      categoryId: undefined,
      note: 'Updated note',
      occurredAt: undefined,
    });
    expect(result.amount).toBe(200000);
  });

  it('should throw InvalidTransactionException when amount <= 0', async () => {
    await expect(
      useCase.execute('user-1', 'tx-1', { amount: -100 }),
    ).rejects.toThrow(InvalidTransactionException);
    expect(repoMock.updateWithBalanceUpdate).not.toHaveBeenCalled();
  });

  it('should propagate InsufficientBalanceException on rollback', async () => {
    repoMock.updateWithBalanceUpdate.mockRejectedValue(new InsufficientBalanceException('CASH'));

    await expect(
      useCase.execute('user-1', 'tx-1', { amount: 9999999 }),
    ).rejects.toThrow(InsufficientBalanceException);
  });
});
