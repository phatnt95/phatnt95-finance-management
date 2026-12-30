import { Injectable } from '@nestjs/common';
import { TransactionResponse } from '@finance/shared-types';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';

@Injectable()
export class DeleteTransactionUseCase {
  constructor(private readonly transactionRepository: ITransactionRepository) {}

  async execute(userId: string, id: string): Promise<TransactionResponse> {
    const deleted = await this.transactionRepository.deleteWithBalanceUpdate(id, userId);
    return deleted.toResponse();
  }
}
