import { Injectable } from '@nestjs/common';
import { TransactionResponse, TransactionType } from '@finance/shared-types';
import { ITransactionRepository } from '../../domain/repositories/transaction.repository.interface';
import { InvalidTransactionException } from '../../domain/errors/transaction.errors';
import { CreateTransactionDto } from '../dtos/create-transaction.dto';

@Injectable()
export class CreateTransactionUseCase {
  constructor(private readonly transactionRepository: ITransactionRepository) {}

  async execute(userId: string, dto: CreateTransactionDto): Promise<TransactionResponse> {
    if (!Number.isInteger(dto.amount) || dto.amount <= 0) {
      throw new InvalidTransactionException('Amount must be a positive integer');
    }

    if (dto.type === TransactionType.TRANSFER) {
      if (!dto.toWalletId) {
        throw new InvalidTransactionException('toWalletId is required for TRANSFER transactions');
      }
      if (dto.toWalletId === dto.walletId) {
        throw new InvalidTransactionException('Source and destination wallets must be different');
      }
      if (dto.categoryId) {
        throw new InvalidTransactionException('categoryId is not allowed for TRANSFER transactions');
      }
    } else {
      if (!dto.categoryId) {
        throw new InvalidTransactionException(
          'categoryId is required for INCOME and EXPENSE transactions',
        );
      }
      if (dto.toWalletId) {
        throw new InvalidTransactionException(
          'toWalletId is not allowed for INCOME and EXPENSE transactions',
        );
      }
    }

    const transaction = await this.transactionRepository.createWithBalanceUpdate({
      userId,
      type: dto.type,
      amount: BigInt(dto.amount),
      walletId: dto.walletId,
      toWalletId: dto.toWalletId ?? null,
      categoryId: dto.categoryId ?? null,
      note: dto.note ?? null,
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : new Date(),
    });

    return transaction.toResponse();
  }
}
