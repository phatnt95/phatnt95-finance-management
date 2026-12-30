/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { WalletType } from '@finance/shared-types';
import { CreateWalletUseCase } from './create-wallet.use-case';
import { IWalletRepository } from '../../domain/repositories/wallet.repository.interface';
import { Wallet } from '../../domain/entities/wallet.entity';
import { InvalidInitialBalanceException } from '../../domain/errors/wallet.errors';

describe('CreateWalletUseCase', () => {
  let useCase: CreateWalletUseCase;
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
        CreateWalletUseCase,
        { provide: IWalletRepository, useValue: walletRepoMock },
      ],
    }).compile();

    useCase = module.get<CreateWalletUseCase>(CreateWalletUseCase);
  });

  it('should create a CASH wallet with initialBalance and return number balance', async () => {
    const now = new Date();
    const createdWallet = new Wallet(
      'wallet-1',
      'user-1',
      'Ví tiền mặt',
      WalletType.CASH,
      500000n,
      500000n,
      'Wallet',
      '#10b981',
      false,
      now,
      now,
    );
    walletRepoMock.create.mockResolvedValue(createdWallet);

    const result = await useCase.execute('user-1', {
      name: 'Ví tiền mặt',
      type: WalletType.CASH,
      initialBalance: 500000,
      icon: 'Wallet',
      color: '#10b981',
    });

    expect(walletRepoMock.create).toHaveBeenCalledWith({
      userId: 'user-1',
      name: 'Ví tiền mặt',
      type: WalletType.CASH,
      initialBalance: 500000n,
      balance: 500000n,
      icon: 'Wallet',
      color: '#10b981',
    });
    expect(typeof result.balance).toBe('number');
    expect(result.balance).toBe(500000);
    expect(result.initialBalance).toBe(500000);
  });

  it('should default initialBalance to 0 when omitted', async () => {
    const now = new Date();
    const createdWallet = new Wallet(
      'wallet-2',
      'user-1',
      'Ví mặc định',
      WalletType.BANK,
      0n,
      0n,
      null,
      null,
      false,
      now,
      now,
    );
    walletRepoMock.create.mockResolvedValue(createdWallet);

    const result = await useCase.execute('user-1', {
      name: 'Ví mặc định',
      type: WalletType.BANK,
    });

    expect(walletRepoMock.create).toHaveBeenCalledWith({
      userId: 'user-1',
      name: 'Ví mặc định',
      type: WalletType.BANK,
      initialBalance: 0n,
      balance: 0n,
      icon: null,
      color: null,
    });
    expect(result.balance).toBe(0);
  });

  it('should throw BadRequestException when initialBalance is negative for non-CREDIT_CARD wallet', async () => {
    await expect(
      useCase.execute('user-1', {
        name: 'Ví tiền mặt',
        type: WalletType.CASH,
        initialBalance: -1000,
      }),
    ).rejects.toThrow(InvalidInitialBalanceException);
    expect(walletRepoMock.create).not.toHaveBeenCalled();
  });

  it('should allow negative initialBalance for CREDIT_CARD wallet', async () => {
    const now = new Date();
    const createdWallet = new Wallet(
      'wallet-3',
      'user-1',
      'Thẻ tín dụng',
      WalletType.CREDIT_CARD,
      -1000n,
      -1000n,
      null,
      null,
      false,
      now,
      now,
    );
    walletRepoMock.create.mockResolvedValue(createdWallet);

    const result = await useCase.execute('user-1', {
      name: 'Thẻ tín dụng',
      type: WalletType.CREDIT_CARD,
      initialBalance: -1000,
    });

    expect(result.balance).toBe(-1000);
    expect(result.type).toBe(WalletType.CREDIT_CARD);
  });
});
