/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { TransactionType } from '@finance/shared-types';
import { GetTransactionUseCase } from './get-transaction.use-case';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';
import { Transaction } from '../../domain/entities/transaction.entity';
import {
  TransactionForbiddenException,
  TransactionNotFoundException,
} from '../../domain/errors/transaction.errors';

describe('GetTransactionUseCase', () => {
  let useCase: GetTransactionUseCase;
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
        GetTransactionUseCase,
        { provide: ITransactionRepository, useValue: repoMock },
      ],
    }).compile();

    useCase = module.get<GetTransactionUseCase>(GetTransactionUseCase);
  });

  it('should return transaction when owned by user', async () => {
    const now = new Date();
    const tx = new Transaction(
      'tx-1',
      'user-1',
      TransactionType.INCOME,
      1000000n,
      'wallet-1',
      'Bank',
      null,
      null,
      'cat-1',
      'Lương',
      null,
      null,
      null,
      now,
      now,
      now,
    );
    repoMock.findById.mockResolvedValue(tx);

    const result = await useCase.execute('user-1', 'tx-1');
    expect(result.id).toBe('tx-1');
    expect(result.amount).toBe(1000000);
  });

  it('should throw TransactionNotFoundException when not found', async () => {
    repoMock.findById.mockResolvedValue(null);
    await expect(useCase.execute('user-1', 'missing')).rejects.toThrow(
      TransactionNotFoundException,
    );
  });

  it('should throw TransactionForbiddenException when owned by another user', async () => {
    const now = new Date();
    const tx = new Transaction(
      'tx-1',
      'user-2',
      TransactionType.INCOME,
      1000000n,
      'wallet-1',
      'Bank',
      null,
      null,
      'cat-1',
      'Lương',
      null,
      null,
      null,
      now,
      now,
      now,
    );
    repoMock.findById.mockResolvedValue(tx);

    await expect(useCase.execute('user-1', 'tx-1')).rejects.toThrow(
      TransactionForbiddenException,
    );
  });
});
