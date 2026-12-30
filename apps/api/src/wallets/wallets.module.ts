import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { WalletsController } from './presentation/controllers/wallets.controller';
import { CreateWalletUseCase } from './application/use-cases/create-wallet.use-case';
import { ListWalletsUseCase } from './application/use-cases/list-wallets.use-case';
import { GetWalletUseCase } from './application/use-cases/get-wallet.use-case';
import { UpdateWalletUseCase } from './application/use-cases/update-wallet.use-case';
import { ArchiveWalletUseCase } from './application/use-cases/archive-wallet.use-case';
import { IWalletRepository } from './domain/repositories/wallet.repository.interface';
import { PrismaWalletRepository } from './infrastructure/repositories/prisma-wallet.repository';

@Module({
  imports: [AuthModule],
  controllers: [WalletsController],
  providers: [
    CreateWalletUseCase,
    ListWalletsUseCase,
    GetWalletUseCase,
    UpdateWalletUseCase,
    ArchiveWalletUseCase,
    {
      provide: IWalletRepository,
      useClass: PrismaWalletRepository,
    },
  ],
  exports: [IWalletRepository],
})
export class WalletsModule {}
