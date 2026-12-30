import { Injectable } from '@nestjs/common';
import { TransactionType } from '@finance/shared-types';
import { PrismaService } from '../../../prisma/prisma.service';
import { Transaction } from '../../../transactions/domain/entities/transaction.entity';
import {
  DashboardSummaryData,
  IDashboardRepository,
  MonthlyCategoryAggregate,
} from '../../domain/repositories/dashboard.repository.interface';

@Injectable()
export class PrismaDashboardRepository implements IDashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getMonthlySummaryData(
    userId: string,
    startUtc: Date,
    endUtc: Date,
    recentLimit: number,
  ): Promise<DashboardSummaryData> {
    const [walletAgg, monthlyTransactions, recentRecords] = await Promise.all([
      this.prisma.wallet.aggregate({
        where: { userId, archived: false },
        _sum: { balance: true },
      }),
      this.prisma.transaction.findMany({
        where: {
          userId,
          occurredAt: {
            gte: startUtc,
            lt: endUtc,
          },
          type: {
            in: [TransactionType.INCOME, TransactionType.EXPENSE],
          },
        },
        select: {
          type: true,
          amount: true,
          categoryId: true,
          category: {
            select: {
              name: true,
              icon: true,
              color: true,
            },
          },
        },
      }),
      this.prisma.transaction.findMany({
        where: { userId },
        include: {
          wallet: true,
          toWallet: true,
          category: true,
        },
        orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
        take: recentLimit,
      }),
    ]);

    let totalIncome = 0n;
    let totalExpense = 0n;
    const categoryMap = new Map<string, MonthlyCategoryAggregate>();

    for (const tx of monthlyTransactions) {
      const txType = tx.type as TransactionType;
      if (txType === TransactionType.INCOME) {
        totalIncome += tx.amount;
      } else if (txType === TransactionType.EXPENSE) {
        totalExpense += tx.amount;
      }

      if (tx.categoryId && tx.category) {
        const key = `${txType}:${tx.categoryId}`;
        const existing = categoryMap.get(key);
        if (existing) {
          existing.amount += tx.amount;
        } else {
          categoryMap.set(key, {
            type: txType,
            categoryId: tx.categoryId,
            categoryName: tx.category.name,
            categoryIcon: tx.category.icon,
            categoryColor: tx.category.color,
            amount: tx.amount,
          });
        }
      }
    }

    const recentTransactions = recentRecords.map(
      (record) =>
        new Transaction(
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
        ),
    );

    return {
      totalBalance: walletAgg._sum.balance ?? 0n,
      totalIncome,
      totalExpense,
      categoryAggregates: Array.from(categoryMap.values()),
      recentTransactions,
    };
  }
}
