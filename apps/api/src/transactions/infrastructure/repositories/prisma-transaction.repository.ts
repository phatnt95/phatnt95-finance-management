import { Injectable } from '@nestjs/common';
import { Prisma, Wallet as PrismaWallet } from '@prisma/client';
import { TransactionType } from '@finance/shared-types';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  WalletForbiddenException,
  WalletNotFoundException,
} from '../../../wallets/domain/errors/wallet.errors';
import {
  CategoryForbiddenException,
  CategoryNotFoundException,
} from '../../../categories/domain/errors/category.errors';
import { Transaction } from '../../domain/entities/transaction.entity';
import {
  InvalidTransactionException,
  TransactionForbiddenException,
  TransactionNotFoundException,
} from '../../domain/errors/transaction.errors';
import {
  CreateTransactionInput,
  ITransactionRepository,
  ListTransactionsFilter,
  PaginatedTransactions,
  UpdateTransactionInput,
} from '../../domain/repositories/transaction.repository.interface';

type TransactionWithRelations = Prisma.TransactionGetPayload<{
  include: {
    wallet: true;
    toWallet: true;
    category: true;
  };
}>;

@Injectable()
export class PrismaTransactionRepository implements ITransactionRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toDomain(record: TransactionWithRelations): Transaction {
    return new Transaction(
      record.id,
      record.userId,
      record.type as TransactionType,
      record.amount,
      record.walletId,
      record.wallet.name,
      record.toWalletId,
      record.toWallet?.name ?? null,
      record.categoryId,
      record.category?.name ?? null,
      record.category?.icon ?? null,
      record.category?.color ?? null,
      record.note,
      record.occurredAt,
      record.createdAt,
      record.updatedAt,
    );
  }

  private async getVerifiedWallet(
    tx: Prisma.TransactionClient,
    walletId: string,
    userId: string,
    requireActive: boolean,
  ): Promise<PrismaWallet> {
    const wallet = await tx.wallet.findUnique({ where: { id: walletId } });
    if (!wallet) {
      throw new WalletNotFoundException(walletId);
    }
    if (wallet.userId !== userId) {
      throw new WalletForbiddenException();
    }
    if (requireActive && wallet.archived) {
      throw new InvalidTransactionException(`Wallet "${wallet.name}" is archived`);
    }
    return wallet;
  }

  async createWithBalanceUpdate(input: CreateTransactionInput): Promise<Transaction> {
    return this.prisma.$transaction(async (tx) => {
      const wallet = await this.getVerifiedWallet(tx, input.walletId, input.userId, true);

      if (input.type === TransactionType.TRANSFER) {
        if (!input.toWalletId) {
          throw new InvalidTransactionException('toWalletId is required for TRANSFER transactions');
        }
        const toWallet = await this.getVerifiedWallet(tx, input.toWalletId, input.userId, true);

        const newSourceBalance = wallet.balance - input.amount;
        const newDestBalance = toWallet.balance + input.amount;

        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: newSourceBalance },
        });
        await tx.wallet.update({
          where: { id: toWallet.id },
          data: { balance: newDestBalance },
        });
      } else {
        if (!input.categoryId) {
          throw new InvalidTransactionException(
            'categoryId is required for INCOME and EXPENSE transactions',
          );
        }
        const category = await tx.category.findUnique({ where: { id: input.categoryId } });
        if (!category) {
          throw new CategoryNotFoundException(input.categoryId);
        }
        if (category.userId !== input.userId) {
          throw new CategoryForbiddenException();
        }
        if (category.archived) {
          throw new InvalidTransactionException(`Category "${category.name}" is archived`);
        }
        if ((category.type as string) !== (input.type as string)) {
          throw new InvalidTransactionException(
            'Category type does not match transaction type',
          );
        }

        const newBalance =
          input.type === TransactionType.INCOME
            ? wallet.balance + input.amount
            : wallet.balance - input.amount;

        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: newBalance },
        });
      }

      const created = await tx.transaction.create({
        data: {
          userId: input.userId,
          type: input.type,
          amount: input.amount,
          walletId: input.walletId,
          toWalletId: input.toWalletId,
          categoryId: input.categoryId,
          note: input.note,
          occurredAt: input.occurredAt,
        },
        include: {
          wallet: true,
          toWallet: true,
          category: true,
        },
      });

      return this.toDomain(created);
    });
  }

  async findById(id: string): Promise<Transaction | null> {
    const record = await this.prisma.transaction.findUnique({
      where: { id },
      include: {
        wallet: true,
        toWallet: true,
        category: true,
      },
    });
    return record ? this.toDomain(record) : null;
  }

  async findAll(filter: ListTransactionsFilter): Promise<PaginatedTransactions> {
    const where: Prisma.TransactionWhereInput = {
      userId: filter.userId,
    };

    if (filter.walletId) {
      where.OR = [{ walletId: filter.walletId }, { toWalletId: filter.walletId }];
    }
    if (filter.categoryId) {
      where.categoryId = filter.categoryId;
    }
    if (filter.type) {
      where.type = filter.type;
    }
    if (filter.fromDate || filter.toDate) {
      where.occurredAt = {
        ...(filter.fromDate ? { gte: filter.fromDate } : {}),
        ...(filter.toDate ? { lte: filter.toDate } : {}),
      };
    }
    if (filter.search) {
      where.note = { contains: filter.search, mode: 'insensitive' };
    }

    const skip = (filter.page - 1) * filter.limit;

    const [records, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        include: {
          wallet: true,
          toWallet: true,
          category: true,
        },
        orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: filter.limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
    };
  }

  async updateWithBalanceUpdate(
    id: string,
    userId: string,
    input: UpdateTransactionInput,
  ): Promise<Transaction> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({ where: { id } });
      if (!existing) {
        throw new TransactionNotFoundException(id);
      }
      if (existing.userId !== userId) {
        throw new TransactionForbiddenException();
      }

      const newType = (input.type ?? existing.type) as TransactionType;
      const newAmount = input.amount ?? existing.amount;
      const newWalletId = input.walletId ?? existing.walletId;

      let newToWalletId: string | null;
      let newCategoryId: string | null;

      if (newType === TransactionType.TRANSFER) {
        if (input.categoryId !== undefined && input.categoryId !== null) {
          throw new InvalidTransactionException('categoryId is not allowed for TRANSFER transactions');
        }
        newCategoryId = null;
        newToWalletId = input.toWalletId !== undefined ? input.toWalletId : existing.toWalletId;
        if (!newToWalletId) {
          throw new InvalidTransactionException('toWalletId is required for TRANSFER transactions');
        }
        if (newToWalletId === newWalletId) {
          throw new InvalidTransactionException('Source and destination wallets must be different');
        }
      } else {
        if (input.toWalletId !== undefined && input.toWalletId !== null) {
          throw new InvalidTransactionException(
            'toWalletId is not allowed for INCOME and EXPENSE transactions',
          );
        }
        newToWalletId = null;
        newCategoryId = input.categoryId !== undefined ? input.categoryId : existing.categoryId;
        if (!newCategoryId) {
          throw new InvalidTransactionException(
            'categoryId is required for INCOME and EXPENSE transactions',
          );
        }
      }

      const walletMap = new Map<string, PrismaWallet>();
      const loadWallet = async (wId: string, requireActive: boolean): Promise<PrismaWallet> => {
        const cached = walletMap.get(wId);
        if (cached) {
          if (requireActive && cached.archived) {
            throw new InvalidTransactionException(`Wallet "${cached.name}" is archived`);
          }
          return cached;
        }
        const loaded = await this.getVerifiedWallet(tx, wId, userId, requireActive);
        walletMap.set(wId, loaded);
        return loaded;
      };

      await loadWallet(existing.walletId, false);
      if (existing.toWalletId) {
        await loadWallet(existing.toWalletId, false);
      }
      await loadWallet(newWalletId, newWalletId !== existing.walletId);
      if (newToWalletId) {
        await loadWallet(newToWalletId, newToWalletId !== existing.toWalletId);
      }

      if (newCategoryId) {
        const category = await tx.category.findUnique({ where: { id: newCategoryId } });
        if (!category) {
          throw new CategoryNotFoundException(newCategoryId);
        }
        if (category.userId !== userId) {
          throw new CategoryForbiddenException();
        }
        if (newCategoryId !== existing.categoryId && category.archived) {
          throw new InvalidTransactionException(`Category "${category.name}" is archived`);
        }
        if ((category.type as string) !== (newType as string)) {
          throw new InvalidTransactionException(
            'Category type does not match transaction type',
          );
        }
      }

      const balanceMap = new Map<string, bigint>();
      for (const [wId, wallet] of walletMap.entries()) {
        balanceMap.set(wId, wallet.balance);
      }

      // 1. Revert existing transaction effect
      const existingType = existing.type as TransactionType;
      if (existingType === TransactionType.INCOME) {
        balanceMap.set(existing.walletId, balanceMap.get(existing.walletId)! - existing.amount);
      } else if (existingType === TransactionType.EXPENSE) {
        balanceMap.set(existing.walletId, balanceMap.get(existing.walletId)! + existing.amount);
      } else if (existingType === TransactionType.TRANSFER) {
        balanceMap.set(existing.walletId, balanceMap.get(existing.walletId)! + existing.amount);
        if (existing.toWalletId) {
          balanceMap.set(
            existing.toWalletId,
            balanceMap.get(existing.toWalletId)! - existing.amount,
          );
        }
      }

      // 2. Apply new transaction effect
      if (newType === TransactionType.INCOME) {
        balanceMap.set(newWalletId, balanceMap.get(newWalletId)! + newAmount);
      } else if (newType === TransactionType.EXPENSE) {
        balanceMap.set(newWalletId, balanceMap.get(newWalletId)! - newAmount);
      } else if (newType === TransactionType.TRANSFER) {
        balanceMap.set(newWalletId, balanceMap.get(newWalletId)! - newAmount);
        if (newToWalletId) {
          balanceMap.set(newToWalletId, balanceMap.get(newToWalletId)! + newAmount);
        }
      }

      // 3. Persist changed wallet balances
      for (const [wId, newBal] of balanceMap.entries()) {
        const wallet = walletMap.get(wId)!;
        if (newBal !== wallet.balance) {
          await tx.wallet.update({
            where: { id: wId },
            data: { balance: newBal },
          });
        }
      }

      const updated = await tx.transaction.update({
        where: { id },
        data: {
          type: newType,
          amount: newAmount,
          walletId: newWalletId,
          toWalletId: newToWalletId,
          categoryId: newCategoryId,
          note: input.note !== undefined ? input.note : existing.note,
          occurredAt: input.occurredAt ?? existing.occurredAt,
        },
        include: {
          wallet: true,
          toWallet: true,
          category: true,
        },
      });

      return this.toDomain(updated);
    });
  }

  async deleteWithBalanceUpdate(id: string, userId: string): Promise<Transaction> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({
        where: { id },
        include: {
          wallet: true,
          toWallet: true,
          category: true,
        },
      });

      if (!existing) {
        throw new TransactionNotFoundException(id);
      }
      if (existing.userId !== userId) {
        throw new TransactionForbiddenException();
      }

      const existingType = existing.type as TransactionType;

      if (existingType === TransactionType.INCOME) {
        const newBal = existing.wallet.balance - existing.amount;
        await tx.wallet.update({
          where: { id: existing.walletId },
          data: { balance: newBal },
        });
      } else if (existingType === TransactionType.EXPENSE) {
        const newBal = existing.wallet.balance + existing.amount;
        await tx.wallet.update({
          where: { id: existing.walletId },
          data: { balance: newBal },
        });
      } else if (existingType === TransactionType.TRANSFER) {
        const newSourceBal = existing.wallet.balance + existing.amount;
        await tx.wallet.update({
          where: { id: existing.walletId },
          data: { balance: newSourceBal },
        });

        if (existing.toWallet && existing.toWalletId) {
          const newDestBal = existing.toWallet.balance - existing.amount;
          await tx.wallet.update({
            where: { id: existing.toWalletId },
            data: { balance: newDestBal },
          });
        }
      }

      await tx.transaction.delete({ where: { id } });

      return this.toDomain(existing);
    });
  }
}
