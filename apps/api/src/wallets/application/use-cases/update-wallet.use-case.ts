import { Inject, Injectable } from '@nestjs/common';
import { WalletResponse } from '@finance/shared-types';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { WalletForbiddenException, WalletNotFoundException } from '../../domain/errors/wallet.errors';
import { UpdateWalletDto } from '../dtos/update-wallet.dto';

@Injectable()
export class UpdateWalletUseCase {
  constructor(
    @Inject(IWalletRepository)
    private readonly walletRepo: IWalletRepository,
  ) {}

  async execute(userId: string, walletId: string, dto: UpdateWalletDto): Promise<WalletResponse> {
    const existing = await this.walletRepo.findById(walletId);
    if (!existing) {
      throw new WalletNotFoundException(walletId);
    }
    if (existing.userId !== userId) {
      throw new WalletForbiddenException();
    }

    const updated = await this.walletRepo.update(walletId, {
      name: dto.name,
      type: dto.type,
      icon: dto.icon,
      color: dto.color,
      archived: dto.archived,
    });

    return updated.toResponse();
  }
}
