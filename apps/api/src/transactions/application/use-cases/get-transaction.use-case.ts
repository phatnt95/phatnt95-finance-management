import { Injectable } from '@nestjs/common';
import { TransactionResponse } from '@finance/shared-types';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';
import {
  TransactionForbiddenException,
  TransactionNotFoundException,
} from '../../domain/errors/transaction.errors';

@Injectable()
export class GetTransactionUseCase {
  constructor(private readonly transactionRepository: ITransactionRepository) {}

  async execute(userId: string, id: string): Promise<TransactionResponse> {
    const transaction = await this.transactionRepository.findById(id);

    if (!transaction) {
      throw new TransactionNotFoundException(id);
    }

    if (transaction.userId !== userId) {
      throw new TransactionForbiddenException();
    }

    return transaction.toResponse();
  }
}
