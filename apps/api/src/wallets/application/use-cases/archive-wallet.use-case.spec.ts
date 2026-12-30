/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { WalletType } from '@finance/shared-types';
import { ArchiveWalletUseCase } from './archive-wallet.use-case';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { Wallet } from '../../domain/entities/wallet.entity';
import { WalletForbiddenException, WalletNotFoundException } from '../../domain/errors/wallet.errors';

describe('ArchiveWalletUseCase', () => {
  let useCase: ArchiveWalletUseCase;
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
        ArchiveWalletUseCase,
        { provide: IWalletRepository, useValue: walletRepoMock },
      ],
    }).compile();

    useCase = module.get<ArchiveWalletUseCase>(ArchiveWalletUseCase);
  });

  it('should archive wallet owned by user', async () => {
    const now = new Date();
    walletRepoMock.findById.mockResolvedValue(
      new Wallet('w1', 'u1', 'Cash', WalletType.CASH, 0n, 500n, null, null, false, now, now),
    );
    walletRepoMock.archive.mockResolvedValue(
      new Wallet('w1', 'u1', 'Cash', WalletType.CASH, 0n, 500n, null, null, true, now, now),
    );

    const result = await useCase.execute('u1', 'w1');
    expect(walletRepoMock.archive).toHaveBeenCalledWith('w1');
    expect(result.archived).toBe(true);
  });

  it('should throw NotFoundException if wallet does not exist', async () => {
    walletRepoMock.findById.mockResolvedValue(null);
    await expect(useCase.execute('u1', 'missing')).rejects.toThrow(WalletNotFoundException);
  });

  it('should throw ForbiddenException if wallet belongs to another user', async () => {
    const now = new Date();
    walletRepoMock.findById.mockResolvedValue(
      new Wallet('w1', 'u2', 'Cash', WalletType.CASH, 0n, 500n, null, null, false, now, now),
    );
    await expect(useCase.execute('u1', 'w1')).rejects.toThrow(WalletForbiddenException);
  });
});
