/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { WalletType } from '@finance/shared-types';
import { GetWalletUseCase } from './get-wallet.use-case';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { Wallet } from '../../domain/entities/wallet.entity';
import { WalletForbiddenException, WalletNotFoundException } from '../../domain/errors/wallet.errors';

describe('GetWalletUseCase', () => {
  let useCase: GetWalletUseCase;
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
        GetWalletUseCase,
        { provide: IWalletRepository, useValue: walletRepoMock },
      ],
    }).compile();

    useCase = module.get<GetWalletUseCase>(GetWalletUseCase);
  });

  it('should return wallet if owned by user', async () => {
    const now = new Date();
    walletRepoMock.findById.mockResolvedValue(
      new Wallet('w1', 'u1', 'Cash', WalletType.CASH, 0n, 1000n, null, null, false, now, now),
    );

    const result = await useCase.execute('u1', 'w1');
    expect(result.id).toBe('w1');
    expect(result.balance).toBe(1000);
  });

  it('should throw NotFoundException if wallet does not exist', async () => {
    walletRepoMock.findById.mockResolvedValue(null);
    await expect(useCase.execute('u1', 'missing')).rejects.toThrow(WalletNotFoundException);
  });

  it('should throw ForbiddenException if wallet belongs to another user', async () => {
    const now = new Date();
    walletRepoMock.findById.mockResolvedValue(
      new Wallet('w1', 'u2', 'Cash', WalletType.CASH, 0n, 1000n, null, null, false, now, now),
    );
    await expect(useCase.execute('u1', 'w1')).rejects.toThrow(WalletForbiddenException);
  });
});
