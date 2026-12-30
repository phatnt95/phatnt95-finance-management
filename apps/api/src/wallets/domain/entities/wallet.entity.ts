import { WalletResponse, WalletType } from '@finance/shared-types';

export class Wallet {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly name: string,
    public readonly type: WalletType,
    public readonly initialBalance: bigint,
    public readonly balance: bigint,
    public readonly icon: string | null,
    public readonly color: string | null,
    public readonly archived: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  toResponse(): WalletResponse {
    return {
      id: this.id,
      userId: this.userId,
      name: this.name,
      type: this.type,
      initialBalance: Number(this.initialBalance),
      balance: Number(this.balance),
      icon: this.icon,
      color: this.color,
      archived: this.archived,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
