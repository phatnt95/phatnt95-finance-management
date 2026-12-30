import { TransactionType } from '@finance/shared-types';
import { Transaction } from '../../../transactions/domain/entities/transaction.entity';

export interface MonthlyCategoryAggregate {
  type: TransactionType;
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  categoryColor: string | null;
  amount: bigint;
}

export interface DashboardSummaryData {
  totalBalance: bigint;
  totalIncome: bigint;
  totalExpense: bigint;
  categoryAggregates: MonthlyCategoryAggregate[];
  recentTransactions: Transaction[];
}

export abstract class IDashboardRepository {
  abstract getMonthlySummaryData(
    userId: string,
    startUtc: Date,
    endUtc: Date,
    recentLimit: number,
  ): Promise<DashboardSummaryData>;
}
