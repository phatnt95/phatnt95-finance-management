import { Inject, Injectable } from '@nestjs/common';
import { WalletResponse, WalletType } from '@finance/shared-types';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { InvalidInitialBalanceException } from '../../domain/errors/wallet.errors';
import { CreateWalletDto } from '../dtos/create-wallet.dto';

@Injectable()
export class CreateWalletUseCase {
  constructor(
    @Inject(IWalletRepository)
    private readonly walletRepo: IWalletRepository,
  ) {}

  async execute(userId: string, dto: CreateWalletDto): Promise<WalletResponse> {
    const initialBalanceNum = dto.initialBalance ?? 0;

    if (dto.type !== WalletType.CREDIT_CARD && initialBalanceNum < 0) {
      throw new InvalidInitialBalanceException();
    }

    const initialBalance = BigInt(initialBalanceNum);
    const wallet = await this.walletRepo.create({
      userId,
      name: dto.name,
      type: dto.type,
      initialBalance,
      balance: initialBalance,
      icon: dto.icon ?? null,
      color: dto.color ?? null,
    });

    return wallet.toResponse();
  }
}
