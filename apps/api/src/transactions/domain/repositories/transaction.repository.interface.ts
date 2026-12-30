import { TransactionType } from '@finance/shared-types';
import { Transaction } from '../entities/transaction.entity';

export interface CreateTransactionInput {
  userId: string;
  type: TransactionType;
  amount: bigint;
  walletId: string;
  toWalletId: string | null;
  categoryId: string | null;
  note: string | null;
  occurredAt: Date;
}

export interface UpdateTransactionInput {
  type?: TransactionType;
  amount?: bigint;
  walletId?: string;
  toWalletId?: string | null;
  categoryId?: string | null;
  note?: string | null;
  occurredAt?: Date;
}

export interface ListTransactionsFilter {
  userId: string;
  walletId?: string;
  categoryId?: string;
  type?: TransactionType;
  fromDate?: Date;
  toDate?: Date;
  search?: string;
  page: number;
  limit: number;
}

export interface PaginatedTransactions {
  items: Transaction[];
  total: number;
}

export abstract class ITransactionRepository {
  abstract createWithBalanceUpdate(input: CreateTransactionInput): Promise<Transaction>;
  abstract findById(id: string): Promise<Transaction | null>;
  abstract findAll(filter: ListTransactionsFilter): Promise<PaginatedTransactions>;
  abstract updateWithBalanceUpdate(
    id: string,
    userId: string,
    input: UpdateTransactionInput,
  ): Promise<Transaction>;
  abstract deleteWithBalanceUpdate(id: string, userId: string): Promise<Transaction>;
}
