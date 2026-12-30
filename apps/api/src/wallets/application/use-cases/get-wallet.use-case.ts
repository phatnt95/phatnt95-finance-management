import { Inject, Injectable } from '@nestjs/common';
import { WalletResponse } from '@finance/shared-types';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { WalletForbiddenException, WalletNotFoundException } from '../../domain/errors/wallet.errors';

@Injectable()
export class GetWalletUseCase {
  constructor(
    @Inject(IWalletRepository)
    private readonly walletRepo: IWalletRepository,
  ) {}

  async execute(userId: string, walletId: string): Promise<WalletResponse> {
    const wallet = await this.walletRepo.findById(walletId);
    if (!wallet) {
      throw new WalletNotFoundException(walletId);
    }
    if (wallet.userId !== userId) {
      throw new WalletForbiddenException();
    }

    return wallet.toResponse();
  }
}
