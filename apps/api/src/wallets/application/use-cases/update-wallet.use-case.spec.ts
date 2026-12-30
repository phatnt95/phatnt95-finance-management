/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { WalletType } from '@finance/shared-types';
import { UpdateWalletUseCase } from './update-wallet.use-case';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { Wallet } from '../../domain/entities/wallet.entity';
import { WalletForbiddenException, WalletNotFoundException } from '../../domain/errors/wallet.errors';

describe('UpdateWalletUseCase', () => {
  let useCase: UpdateWalletUseCase;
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
        UpdateWalletUseCase,
        { provide: IWalletRepository, useValue: walletRepoMock },
      ],
    }).compile();

    useCase = module.get<UpdateWalletUseCase>(UpdateWalletUseCase);
  });

  it('should update wallet metadata', async () => {
    const now = new Date();
    walletRepoMock.findById.mockResolvedValue(
      new Wallet('w1', 'u1', 'Cash', WalletType.CASH, 0n, 500n, null, null, false, now, now),
    );
    walletRepoMock.update.mockResolvedValue(
      new Wallet('w1', 'u1', 'New Name', WalletType.BANK, 0n, 500n, 'Bank', '#000', false, now, now),
    );

    const result = await useCase.execute('u1', 'w1', {
      name: 'New Name',
      type: WalletType.BANK,
      icon: 'Bank',
      color: '#000',
    });

    expect(walletRepoMock.update).toHaveBeenCalledWith('w1', {
      name: 'New Name',
      type: WalletType.BANK,
      icon: 'Bank',
      color: '#000',
      archived: undefined,
    });
    expect(result.name).toBe('New Name');
  });

  it('should throw NotFoundException if wallet does not exist', async () => {
    walletRepoMock.findById.mockResolvedValue(null);
    await expect(useCase.execute('u1', 'missing', { name: 'X' })).rejects.toThrow(
      WalletNotFoundException,
    );
  });

  it('should throw ForbiddenException if wallet belongs to another user', async () => {
    const now = new Date();
    walletRepoMock.findById.mockResolvedValue(
      new Wallet('w1', 'u2', 'Cash', WalletType.CASH, 0n, 500n, null, null, false, now, now),
    );
    await expect(useCase.execute('u1', 'w1', { name: 'X' })).rejects.toThrow(
      WalletForbiddenException,
    );
  });
});
