import { Injectable } from '@nestjs/common';
import { TransactionResponse } from '@finance/shared-types';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';
import { InvalidTransactionException } from '../../domain/errors/transaction.errors';
import { UpdateTransactionDto } from '../dtos/update-transaction.dto';

@Injectable()
export class UpdateTransactionUseCase {
  constructor(private readonly transactionRepository: ITransactionRepository) {}

  async execute(
    userId: string,
    id: string,
    dto: UpdateTransactionDto,
  ): Promise<TransactionResponse> {
    if (dto.amount !== undefined && (!Number.isInteger(dto.amount) || dto.amount <= 0)) {
      throw new InvalidTransactionException('Amount must be a positive integer');
    }

    const updated = await this.transactionRepository.updateWithBalanceUpdate(id, userId, {
      type: dto.type,
      amount: dto.amount !== undefined ? BigInt(dto.amount) : undefined,
      walletId: dto.walletId,
      toWalletId: dto.toWalletId,
      categoryId: dto.categoryId,
      note: dto.note,
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
    });

    return updated.toResponse();
  }
}
