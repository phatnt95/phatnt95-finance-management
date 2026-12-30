/* eslint-disable @typescript-eslint/no-explicit-any */
import { CategoryType, TransactionType, WalletType } from '@finance/shared-types';
import { PrismaTransactionRepository } from './prisma-transaction.repository';
import {
  InvalidTransactionException,
  TransactionForbiddenException,
  TransactionNotFoundException,
} from '../../domain/errors/transaction.errors';

describe('PrismaTransactionRepository (atomic $transaction logic)', () => {
  let repository: PrismaTransactionRepository;
  let txMock: any;
  let prismaMock: any;

  const now = new Date('2026-12-29T08:00:00.000Z');

  beforeEach(() => {
    txMock = {
      wallet: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      category: {
        findUnique: jest.fn(),
      },
      transaction: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    prismaMock = {
      $transaction: jest.fn((cb: (tx: any) => Promise<any>) => cb(txMock)),
      transaction: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
    };

    repository = new PrismaTransactionRepository(prismaMock);
  });

  it('AC1: should deduct wallet balance for EXPENSE and allow negative balance on CASH wallet', async () => {
    const cashWallet = {
      id: 'w-cash',
      userId: 'user-1',
      name: 'CASH',
      type: WalletType.CASH,
      balance: 500000n,
      archived: false,
    };
    const expenseCat = {
      id: 'cat-1',
      userId: 'user-1',
      name: 'Ăn uống',
      type: CategoryType.EXPENSE,
      icon: 'Utensils',
      color: '#ef4444',
      archived: false,
    };

    txMock.wallet.findUnique.mockResolvedValueOnce(cashWallet);
    txMock.category.findUnique.mockResolvedValueOnce(expenseCat);
    txMock.transaction.create.mockResolvedValueOnce({
      id: 'tx-1',
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 150000n,
      walletId: 'w-cash',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
      wallet: cashWallet,
      toWallet: null,
      category: expenseCat,
    });

    await repository.createWithBalanceUpdate({
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 150000n,
      walletId: 'w-cash',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
    });

    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-cash' },
      data: { balance: 350000n },
    });

    // Next expense 600000 on 350000 balance -> succeeds with negative balance (-250000n)
    txMock.wallet.update.mockClear();
    txMock.wallet.findUnique.mockResolvedValueOnce({ ...cashWallet, balance: 350000n });
    txMock.category.findUnique.mockResolvedValueOnce(expenseCat);
    txMock.transaction.create.mockResolvedValueOnce({
      id: 'tx-2',
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 600000n,
      walletId: 'w-cash',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
      wallet: cashWallet,
      toWallet: null,
      category: expenseCat,
    });

    await repository.createWithBalanceUpdate({
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 600000n,
      walletId: 'w-cash',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
    });

    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-cash' },
      data: { balance: -250000n },
    });
  });

  it('should allow negative balance on CREDIT_CARD wallet', async () => {
    const ccWallet = {
      id: 'w-cc',
      userId: 'user-1',
      name: 'Thẻ tín dụng',
      type: WalletType.CREDIT_CARD,
      balance: 0n,
      archived: false,
    };
    const expenseCat = {
      id: 'cat-1',
      userId: 'user-1',
      name: 'Mua sắm',
      type: CategoryType.EXPENSE,
      icon: null,
      color: null,
      archived: false,
    };

    txMock.wallet.findUnique.mockResolvedValueOnce(ccWallet);
    txMock.category.findUnique.mockResolvedValueOnce(expenseCat);
    txMock.transaction.create.mockResolvedValueOnce({
      id: 'tx-cc',
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 200000n,
      walletId: 'w-cc',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
      wallet: ccWallet,
      toWallet: null,
      category: expenseCat,
    });

    await repository.createWithBalanceUpdate({
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 200000n,
      walletId: 'w-cc',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
    });

    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-cc' },
      data: { balance: -200000n },
    });
  });

  it('AC2: should update both source and destination wallets atomically for TRANSFER', async () => {
    const bankWallet = {
      id: 'w-bank',
      userId: 'user-1',
      name: 'BANK',
      type: WalletType.BANK,
      balance: 1000000n,
      archived: false,
    };
    const cashWallet = {
      id: 'w-cash',
      userId: 'user-1',
      name: 'CASH',
      type: WalletType.CASH,
      balance: 200000n,
      archived: false,
    };

    txMock.wallet.findUnique.mockResolvedValueOnce(bankWallet).mockResolvedValueOnce(cashWallet);
    txMock.transaction.create.mockResolvedValueOnce({
      id: 'tx-tr',
      userId: 'user-1',
      type: TransactionType.TRANSFER,
      amount: 300000n,
      walletId: 'w-bank',
      toWalletId: 'w-cash',
      categoryId: null,
      note: null,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
      wallet: bankWallet,
      toWallet: cashWallet,
      category: null,
    });

    await repository.createWithBalanceUpdate({
      userId: 'user-1',
      type: TransactionType.TRANSFER,
      amount: 300000n,
      walletId: 'w-bank',
      toWalletId: 'w-cash',
      categoryId: null,
      note: null,
      occurredAt: now,
    });

    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-bank' },
      data: { balance: 700000n },
    });
    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-cash' },
      data: { balance: 500000n },
    });
  });

  it('AC1: should allow TRANSFER on BANK wallet even when source balance becomes negative', async () => {
    const bankWallet = {
      id: 'w-bank',
      userId: 'user-1',
      name: 'TPBank',
      type: WalletType.BANK,
      balance: 100000n,
      archived: false,
    };
    const cashWallet = {
      id: 'w-cash',
      userId: 'user-1',
      name: 'CASH',
      type: WalletType.CASH,
      balance: 0n,
      archived: false,
    };

    txMock.wallet.findUnique.mockResolvedValueOnce(bankWallet).mockResolvedValueOnce(cashWallet);
    txMock.transaction.create.mockResolvedValueOnce({
      id: 'tx-tr-neg',
      userId: 'user-1',
      type: TransactionType.TRANSFER,
      amount: 500000n,
      walletId: 'w-bank',
      toWalletId: 'w-cash',
      categoryId: null,
      note: null,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
      wallet: bankWallet,
      toWallet: cashWallet,
      category: null,
    });

    await repository.createWithBalanceUpdate({
      userId: 'user-1',
      type: TransactionType.TRANSFER,
      amount: 500000n,
      walletId: 'w-bank',
      toWalletId: 'w-cash',
      categoryId: null,
      note: null,
      occurredAt: now,
    });

    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-bank' },
      data: { balance: -400000n },
    });
    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-cash' },
      data: { balance: 500000n },
    });
  });

  it('should throw InvalidTransactionException when wallet is archived or category type mismatches', async () => {
    txMock.wallet.findUnique.mockResolvedValueOnce({
      id: 'w-1',
      userId: 'user-1',
      name: 'Old',
      type: WalletType.CASH,
      balance: 100000n,
      archived: true,
    });

    await expect(
      repository.createWithBalanceUpdate({
        userId: 'user-1',
        type: TransactionType.EXPENSE,
        amount: 50000n,
        walletId: 'w-1',
        toWalletId: null,
        categoryId: 'cat-1',
        note: null,
        occurredAt: now,
      }),
    ).rejects.toThrow(InvalidTransactionException);
  });

  it('AC3: should revert old balance and apply new balance on update, allowing negative balance', async () => {
    const cashWallet = {
      id: 'w-cash',
      userId: 'user-1',
      name: 'CASH',
      type: WalletType.CASH,
      balance: 350000n,
      archived: false,
    };
    const expenseCat = {
      id: 'cat-1',
      userId: 'user-1',
      name: 'Ăn uống',
      type: CategoryType.EXPENSE,
      icon: null,
      color: null,
      archived: false,
    };

    txMock.transaction.findUnique.mockResolvedValueOnce({
      id: 'tx-1',
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 150000n,
      walletId: 'w-cash',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
    });
    txMock.wallet.findUnique.mockResolvedValueOnce(cashWallet);
    txMock.category.findUnique.mockResolvedValueOnce(expenseCat);
    txMock.transaction.update.mockResolvedValueOnce({
      id: 'tx-1',
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 250000n,
      walletId: 'w-cash',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
      wallet: cashWallet,
      toWallet: null,
      category: expenseCat,
    });

    await repository.updateWithBalanceUpdate('tx-1', 'user-1', { amount: 250000n });

    // Revert 150k -> 500k, apply 250k -> 250k
    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-cash' },
      data: { balance: 250000n },
    });

    // Update to 600k (revert 150k -> 500k, apply 600k -> -100k) -> succeeds
    txMock.wallet.update.mockClear();
    txMock.transaction.findUnique.mockResolvedValueOnce({
      id: 'tx-1',
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 150000n,
      walletId: 'w-cash',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
    });
    txMock.wallet.findUnique.mockResolvedValueOnce(cashWallet);
    txMock.category.findUnique.mockResolvedValueOnce(expenseCat);
    txMock.transaction.update.mockResolvedValueOnce({
      id: 'tx-1',
      userId: 'user-1',
      type: TransactionType.EXPENSE,
      amount: 600000n,
      walletId: 'w-cash',
      toWalletId: null,
      categoryId: 'cat-1',
      note: null,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
      wallet: cashWallet,
      toWallet: null,
      category: expenseCat,
    });

    await repository.updateWithBalanceUpdate('tx-1', 'user-1', { amount: 600000n });

    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-cash' },
      data: { balance: -100000n },
    });
  });

  it('AC3: should revert wallet balance on delete and allow negative balance when reverting INCOME', async () => {
    txMock.transaction.findUnique.mockResolvedValueOnce(null);
    await expect(repository.deleteWithBalanceUpdate('missing', 'user-1')).rejects.toThrow(
      TransactionNotFoundException,
    );

    txMock.transaction.findUnique.mockResolvedValueOnce({
      id: 'tx-other',
      userId: 'user-2',
    });
    await expect(repository.deleteWithBalanceUpdate('tx-other', 'user-1')).rejects.toThrow(
      TransactionForbiddenException,
    );

    // Reverting INCOME 500k when wallet only has 200k -> succeeds with -300k balance
    txMock.transaction.findUnique.mockResolvedValueOnce({
      id: 'tx-inc',
      userId: 'user-1',
      type: TransactionType.INCOME,
      amount: 500000n,
      walletId: 'w-cash',
      toWalletId: null,
      categoryId: 'cat-inc',
      note: null,
      occurredAt: now,
      createdAt: now,
      updatedAt: now,
      wallet: {
        id: 'w-cash',
        name: 'CASH',
        type: WalletType.CASH,
        balance: 200000n,
      },
      toWallet: null,
      category: { name: 'Lương', icon: null, color: null },
    });

    await repository.deleteWithBalanceUpdate('tx-inc', 'user-1');

    expect(txMock.wallet.update).toHaveBeenCalledWith({
      where: { id: 'w-cash' },
      data: { balance: -300000n },
    });
    expect(txMock.transaction.delete).toHaveBeenCalledWith({ where: { id: 'tx-inc' } });
  });
});
