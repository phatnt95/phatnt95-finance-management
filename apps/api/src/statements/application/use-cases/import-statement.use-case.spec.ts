import { CategoryType, WalletType } from '@finance/shared-types';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  InvalidTransactionException,
} from '../../../transactions/domain/errors/transaction.errors';
import { ImportStatementUseCase } from './import-statement.use-case';

describe('ImportStatementUseCase', () => {
  const userId = 'user-1';
  const walletId = 'wallet-1';
  const catExpenseId = 'cat-expense';
  const catIncomeId = 'cat-income';

  let useCase: ImportStatementUseCase;
  let txMock: {
    wallet: { findUnique: jest.Mock; update: jest.Mock };
    category: { findMany: jest.Mock };
    transaction: { createMany: jest.Mock };
  };
  let prisma: { $transaction: jest.Mock };

  beforeEach(() => {
    txMock = {
      wallet: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      category: {
        findMany: jest.fn(),
      },
      transaction: {
        createMany: jest.fn(),
      },
    };
    prisma = {
      $transaction: jest.fn((cb: (tx: typeof txMock) => Promise<unknown>) => cb(txMock)),
    };
    useCase = new ImportStatementUseCase(prisma as unknown as PrismaService);
  });

  it('bulk inserts transactions and updates wallet balance atomically', async () => {
    txMock.wallet.findUnique.mockResolvedValue({
      id: walletId,
      userId,
      name: 'VCB',
      type: WalletType.BANK,
      balance: 1_000_000n,
      archived: false,
    });
    txMock.category.findMany.mockResolvedValue([
      { id: catIncomeId, userId, name: 'Lương', type: CategoryType.INCOME, archived: false },
      { id: catExpenseId, userId, name: 'Ăn uống', type: CategoryType.EXPENSE, archived: false },
    ]);

    const result = await useCase.execute(userId, {
      walletId,
      items: [
        {
          type: CategoryType.INCOME,
          amount: 500_000,
          categoryId: catIncomeId,
          occurredAt: '2026-12-10T00:00:00.000Z',
          note: 'Thuong',
        },
        {
          type: CategoryType.EXPENSE,
          amount: 200_000,
          categoryId: catExpenseId,
          occurredAt: '2026-12-11T00:00:00.000Z',
          note: 'An toi',
        },
      ],
    });

    expect(result).toEqual({
      importedCount: 2,
      walletId,
      newBalance: 1_300_000,
    });
    expect(txMock.transaction.createMany).toHaveBeenCalledTimes(1);
    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: walletId },
      data: { balance: 1_300_000n },
    });
  });

  it('allows negative balance for non-credit-card wallets (CASH/BANK/E_WALLET)', async () => {
    txMock.wallet.findUnique.mockResolvedValue({
      id: walletId,
      userId,
      name: 'Tien mat',
      type: WalletType.CASH,
      balance: 100_000n,
      archived: false,
    });
    txMock.category.findMany.mockResolvedValue([
      { id: catExpenseId, userId, name: 'Ăn uống', type: CategoryType.EXPENSE, archived: false },
    ]);

    const result = await useCase.execute(userId, {
      walletId,
      items: [
        {
          type: CategoryType.EXPENSE,
          amount: 250_000,
          categoryId: catExpenseId,
          occurredAt: '2026-12-11T00:00:00.000Z',
        },
      ],
    });

    expect(result).toEqual({
      importedCount: 1,
      walletId,
      newBalance: -150_000,
    });
    expect(txMock.transaction.createMany).toHaveBeenCalledTimes(1);
    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: walletId },
      data: { balance: -150_000n },
    });
  });

  it('allows negative balance for CREDIT_CARD wallets', async () => {
    txMock.wallet.findUnique.mockResolvedValue({
      id: walletId,
      userId,
      name: 'Visa',
      type: WalletType.CREDIT_CARD,
      balance: 0n,
      archived: false,
    });
    txMock.category.findMany.mockResolvedValue([
      { id: catExpenseId, userId, name: 'Ăn uống', type: CategoryType.EXPENSE, archived: false },
    ]);

    const result = await useCase.execute(userId, {
      walletId,
      items: [
        {
          type: CategoryType.EXPENSE,
          amount: 250_000,
          categoryId: catExpenseId,
          occurredAt: '2026-12-11T00:00:00.000Z',
        },
      ],
    });

    expect(result.newBalance).toBe(-250_000);
    expect(txMock.transaction.createMany).toHaveBeenCalledTimes(1);
  });

  it('throws InvalidTransactionException when category type does not match item type', async () => {
    txMock.wallet.findUnique.mockResolvedValue({
      id: walletId,
      userId,
      name: 'VCB',
      type: WalletType.BANK,
      balance: 1_000_000n,
      archived: false,
    });
    txMock.category.findMany.mockResolvedValue([
      { id: catIncomeId, userId, name: 'Lương', type: CategoryType.INCOME, archived: false },
    ]);

    await expect(
      useCase.execute(userId, {
        walletId,
        items: [
          {
            type: CategoryType.EXPENSE,
            amount: 50_000,
            categoryId: catIncomeId,
            occurredAt: '2026-12-11T00:00:00.000Z',
          },
        ],
      }),
    ).rejects.toThrow(InvalidTransactionException);
  });

  it('throws InvalidTransactionException when items array is empty', async () => {
    await expect(useCase.execute(userId, { walletId, items: [] })).rejects.toThrow(
      InvalidTransactionException,
    );
  });
});
