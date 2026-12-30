/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { WalletType } from '@finance/shared-types';
import { ListWalletsUseCase } from './list-wallets.use-case';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { Wallet } from '../../domain/entities/wallet.entity';

describe('ListWalletsUseCase', () => {
  let useCase: ListWalletsUseCase;
  let walletRepoMock: jest.Mocked<IWalletRepository>;

  beforeEach(async () => {
    walletRepoMock = {
      create: jest.fn(),
      findAllByUserId: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      archive: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListWalletsUseCase,
        { provide: IWalletRepository, useValue: walletRepoMock },
      ],
    }).compile();

    useCase = module.get<ListWalletsUseCase>(ListWalletsUseCase);
  });

  it('should list non-archived wallets by default and calculate totalBalance', async () => {
    const now = new Date();
    walletRepoMock.findAllByUserId.mockResolvedValue([
      new Wallet('w1', 'u1', 'Cash', WalletType.CASH, 100n, 150n, null, null, false, now, now),
      new Wallet('w2', 'u1', 'Bank', WalletType.BANK, 200n, 350n, null, null, false, now, now),
    ]);

    const result = await useCase.execute('u1');

    expect(walletRepoMock.findAllByUserId).toHaveBeenCalledWith('u1', false);
    expect(result.wallets).toHaveLength(2);
    expect(result.totalBalance).toBe(500);
  });

  it('should pass includeArchived=true and exclude archived wallets from totalBalance', async () => {
    const now = new Date();
    walletRepoMock.findAllByUserId.mockResolvedValue([
      new Wallet('w1', 'u1', 'Cash', WalletType.CASH, 100n, 150n, null, null, false, now, now),
      new Wallet('w2', 'u1', 'Old', WalletType.BANK, 200n, 1000n, null, null, true, now, now),
    ]);

    const result = await useCase.execute('u1', true);

    expect(walletRepoMock.findAllByUserId).toHaveBeenCalledWith('u1', true);
    expect(result.wallets).toHaveLength(2);
    expect(result.totalBalance).toBe(150);
  });
});
