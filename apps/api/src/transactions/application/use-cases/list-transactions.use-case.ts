import { Injectable } from '@nestjs/common';
import { TransactionListResponse } from '@finance/shared-types';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';
import { InvalidTransactionException } from '../../domain/errors/transaction.errors';
import { ListTransactionsQueryDto } from '../dtos/list-transactions-query.dto';

@Injectable()
export class ListTransactionsUseCase {
  constructor(private readonly transactionRepository: ITransactionRepository) {}

  async execute(userId: string, query: ListTransactionsQueryDto): Promise<TransactionListResponse> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    if (limit > 100) {
      throw new InvalidTransactionException('limit must not exceed 100');
    }

    const fromDate = query.fromDate ? new Date(query.fromDate) : undefined;
    const toDate = query.toDate
      ? /^\d{4}-\d{2}-\d{2}$/.test(query.toDate)
        ? new Date(`${query.toDate}T23:59:59.999Z`)
        : new Date(query.toDate)
      : undefined;

    if (fromDate && toDate && fromDate > toDate) {
      throw new InvalidTransactionException('fromDate must not be after toDate');
    }

    const { items, total } = await this.transactionRepository.findAll({
      userId,
      walletId: query.walletId,
      categoryId: query.categoryId,
      type: query.type,
      fromDate,
      toDate,
      search: query.search || undefined,
      page,
      limit,
    });

    return {
      items: items.map((item) => item.toResponse()),
      pagination: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
    };
  }
}
