import { Injectable } from '@nestjs/common';
import {
  CategoryType,
  ImportStatementResponse,
  TransactionType,
} from '@finance/shared-types';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  WalletForbiddenException,
  WalletNotFoundException,
} from '../../../wallets/domain/errors/wallet.errors';
import {
  CategoryForbiddenException,
  CategoryNotFoundException,
} from '../../../categories/domain/errors/category.errors';
import {
  InvalidTransactionException,
} from '../../../transactions/domain/errors/transaction.errors';
import { ImportStatementDto } from '../dtos/import-statement.dto';

const MAX_IMPORT_ITEMS = 500;

@Injectable()
export class ImportStatementUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(userId: string, dto: ImportStatementDto): Promise<ImportStatementResponse> {
    if (!dto.items || dto.items.length === 0) {
      throw new InvalidTransactionException('At least one transaction item is required');
    }
    if (dto.items.length > MAX_IMPORT_ITEMS) {
      throw new InvalidTransactionException(
        `Cannot import more than ${MAX_IMPORT_ITEMS} transactions at once`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { id: dto.walletId } });
      if (!wallet) {
        throw new WalletNotFoundException(dto.walletId);
      }
      if (wallet.userId !== userId) {
        throw new WalletForbiddenException();
      }
      if (wallet.archived) {
        throw new InvalidTransactionException(`Wallet "${wallet.name}" is archived`);
      }

      const uniqueCategoryIds = Array.from(new Set(dto.items.map((item) => item.categoryId)));
      const categories = await tx.category.findMany({
        where: { id: { in: uniqueCategoryIds } },
      });
      const categoryMap = new Map(categories.map((c) => [c.id, c]));

      let netDelta = 0n;
      const createData = dto.items.map((item) => {
        if (!Number.isInteger(item.amount) || item.amount <= 0) {
          throw new InvalidTransactionException('Amount must be a positive integer');
        }

        const occurredAtDate = new Date(item.occurredAt);
        if (Number.isNaN(occurredAtDate.getTime())) {
          throw new InvalidTransactionException('Invalid occurredAt timestamp');
        }

        const category = categoryMap.get(item.categoryId);
        if (!category) {
          throw new CategoryNotFoundException(item.categoryId);
        }
        if (category.userId !== userId) {
          throw new CategoryForbiddenException();
        }
        if (category.archived) {
          throw new InvalidTransactionException(`Category "${category.name}" is archived`);
        }
        if ((category.type as string) !== (item.type as string)) {
          throw new InvalidTransactionException(
            `Category "${category.name}" has type "${category.type}", which does not match "${item.type}"`,
          );
        }

        const amountBigInt = BigInt(item.amount);
        netDelta += item.type === CategoryType.INCOME ? amountBigInt : -amountBigInt;

        return {
          userId,
          walletId: wallet.id,
          categoryId: category.id,
          type:
            item.type === CategoryType.INCOME
              ? TransactionType.INCOME
              : TransactionType.EXPENSE,
          amount: amountBigInt,
          note: item.note?.trim() || null,
          occurredAt: occurredAtDate,
        };
      });

      const newBalance = wallet.balance + netDelta;

      await tx.transaction.createMany({ data: createData });
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: newBalance },
      });

      return {
        importedCount: createData.length,
        walletId: wallet.id,
        newBalance: Number(newBalance),
      };
    });
  }
}
