import { Inject, Injectable } from '@nestjs/common';
import { WalletResponse } from '@finance/shared-types';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { WalletForbiddenException, WalletNotFoundException } from '../../domain/errors/wallet.errors';

@Injectable()
export class ArchiveWalletUseCase {
  constructor(
    @Inject(IWalletRepository)
    private readonly walletRepo: IWalletRepository,
  ) {}

  async execute(userId: string, walletId: string): Promise<WalletResponse> {
    const existing = await this.walletRepo.findById(walletId);
    if (!existing) {
      throw new WalletNotFoundException(walletId);
    }
    if (existing.userId !== userId) {
      throw new WalletForbiddenException();
    }

    const archived = await this.walletRepo.archive(walletId);
    return archived.toResponse();
  }
}
