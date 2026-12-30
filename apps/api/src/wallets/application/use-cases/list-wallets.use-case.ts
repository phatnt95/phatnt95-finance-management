import { Inject, Injectable } from '@nestjs/common';
import { WalletListResponse } from '@finance/shared-types';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';

@Injectable()
export class ListWalletsUseCase {
  constructor(
    @Inject(IWalletRepository)
    private readonly walletRepo: IWalletRepository,
  ) {}

  async execute(userId: string, includeArchived = false): Promise<WalletListResponse> {
    const wallets = await this.walletRepo.findAllByUserId(userId, includeArchived);
    const walletResponses = wallets.map((w) => w.toResponse());
    const totalBalance = walletResponses
      .filter((w) => !w.archived)
      .reduce((sum, w) => sum + w.balance, 0);

    return {
      wallets: walletResponses,
      totalBalance,
    };
  }
}
