/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { TransactionType } from '@finance/shared-types';
import { DeleteTransactionUseCase } from './delete-transaction.use-case';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';
import { Transaction } from '../../domain/entities/transaction.entity';
import {
  TransactionNotFoundException,
} from '../../domain/errors/transaction.errors';

describe('DeleteTransactionUseCase', () => {
  let useCase: DeleteTransactionUseCase;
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
        DeleteTransactionUseCase,
        { provide: ITransactionRepository, useValue: repoMock },
      ],
    }).compile();

    useCase = module.get<DeleteTransactionUseCase>(DeleteTransactionUseCase);
  });

  it('should delete transaction and return snapshot', async () => {
    const now = new Date();
    const deleted = new Transaction(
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
      null,
      null,
      null,
      now,
      now,
      now,
    );
    repoMock.deleteWithBalanceUpdate.mockResolvedValue(deleted);

    const result = await useCase.execute('user-1', 'tx-1');
    expect(repoMock.deleteWithBalanceUpdate).toHaveBeenCalledWith('tx-1', 'user-1');
    expect(result.id).toBe('tx-1');
  });

  it('should delete INCOME transaction even when reverting causes negative balance', async () => {
    const now = new Date();
    const deleted = new Transaction(
      'tx-inc',
      'user-1',
      TransactionType.INCOME,
      500000n,
      'wallet-1',
      'CASH',
      null,
      null,
      'cat-inc',
      'Lương',
      null,
      null,
      null,
      now,
      now,
      now,
    );
    repoMock.deleteWithBalanceUpdate.mockResolvedValue(deleted);

    const result = await useCase.execute('user-1', 'tx-inc');
    expect(repoMock.deleteWithBalanceUpdate).toHaveBeenCalledWith('tx-inc', 'user-1');
    expect(result.id).toBe('tx-inc');
  });

  it('should propagate TransactionNotFoundException when transaction does not exist', async () => {
    repoMock.deleteWithBalanceUpdate.mockRejectedValue(new TransactionNotFoundException('tx-999'));

    await expect(useCase.execute('user-1', 'tx-999')).rejects.toThrow(
      TransactionNotFoundException,
    );
  });
});
