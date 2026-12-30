import { TransactionResponse, TransactionType } from '@finance/shared-types';

export class Transaction {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly type: TransactionType,
    public readonly amount: bigint,
    public readonly walletId: string,
    public readonly walletName: string,
    public readonly toWalletId: string | null,
    public readonly toWalletName: string | null,
    public readonly categoryId: string | null,
    public readonly categoryName: string | null,
    public readonly categoryIcon: string | null,
    public readonly categoryColor: string | null,
    public readonly note: string | null,
    public readonly occurredAt: Date,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  toResponse(): TransactionResponse {
    return {
      id: this.id,
      userId: this.userId,
      type: this.type,
      amount: Number(this.amount),
      walletId: this.walletId,
      walletName: this.walletName,
      toWalletId: this.toWalletId,
      toWalletName: this.toWalletName,
      categoryId: this.categoryId,
      categoryName: this.categoryName,
      categoryIcon: this.categoryIcon,
      categoryColor: this.categoryColor,
      note: this.note,
      occurredAt: this.occurredAt.toISOString(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
